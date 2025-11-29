// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const { requireAuth } = require('../middleware/auth');

const {
  SMTP_HOST,
  SMTP_PORT,
  SMTP_SECURE,
  SMTP_USER,
  SMTP_PASS,
  EMAIL_FROM,
  JWT_SECRET,
  OTP_EXPIRE_MINUTES,
  BCRYPT_SALT_ROUNDS,
  JWT_EXPIRES_HOURS
} = process.env;

const SALT_ROUNDS = parseInt(BCRYPT_SALT_ROUNDS || '10', 10);
const OTP_TTL_MIN = parseInt(OTP_EXPIRE_MINUTES || '15', 10);
const JWT_HOURS = parseInt(JWT_EXPIRES_HOURS || '8', 10);

// Nodemailer transporter (dev-friendly: Ethereal fallback)
let transporter;
let etherealInfo = null;
(async () => {
  try {
    if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
      transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT ? parseInt(SMTP_PORT) : 587,
        secure: SMTP_SECURE === 'true',
        auth: { user: SMTP_USER, pass: SMTP_PASS },
      });
      console.log('Auth: using configured SMTP host.');
    } else {
      const testAccount = await nodemailer.createTestAccount();
      etherealInfo = testAccount;
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: { user: testAccount.user, pass: testAccount.pass },
      });
      console.log('Auth: using Ethereal test account for dev. Login at https://ethereal.email with:');
      console.log('  user:', testAccount.user);
      console.log('  pass:', testAccount.pass);
    }
  } catch (err) {
    console.warn('Auth: transporter setup failed:', err && err.message ? err.message : err);
    transporter = null;
  }
})();

/**
 * Helper to send mail (non-fatal)
 */
async function trySendMail({ to, subject, text, html }) {
  if (!transporter) {
    console.warn('trySendMail: no transporter available, skipping send.');
    return null;
  }
  try {
    const info = await transporter.sendMail({
      from: EMAIL_FROM || SMTP_USER || 'no-reply@ims.local',
      to,
      subject,
      text,
      html,
    });
    if (etherealInfo && info && info.messageId) {
      const preview = nodemailer.getTestMessageUrl(info);
      console.log('Ethereal preview URL:', preview);
    }
    return info;
  } catch (err) {
    console.warn('trySendMail error:', err && err.message ? err.message : err);
    return null;
  }
}

/**
 * Utility: sign JWT (throws if JWT_SECRET not configured)
 */
function signToken(payload, opts = {}) {
  if (!JWT_SECRET) {
    // fail-fast in environments where JWT must be present
    throw new Error('JWT_SECRET not configured');
  }
  const expiresIn = opts.expiresIn || `${JWT_HOURS}h`;
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

// ---------------- SIGNUP ----------------
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'name, email & password are required' });
    }

    const emailNorm = email.trim().toLowerCase();
    if (password.length < 6) return res.status(400).json({ error: 'password must be at least 6 characters' });

    // Check existing user
    const exists = await User.findOne({ email: emailNorm });
    if (exists) return res.status(400).json({ error: 'user with that email already exists' });

    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({ name: (name || '').trim(), email: emailNorm, passwordHash: hash });

    // Return minimal user info and a token
    let token = null;
    try {
      token = signToken({ id: user._id, email: user.email });
    } catch (e) {
      // if JWT secret missing, still return user id but log server-side
      console.error('signup: JWT secret not configured, returning user id without token.');
    }

    return res.status(201).json({
      id: user._id,
      email: user.email,
      name: user.name,
      token,
    });
  } catch (err) {
    console.error('signup error:', err);
    // Duplicate key error
    if (err && err.code === 11000) {
      return res.status(400).json({ error: 'email already in use' });
    }
    return res.status(500).json({ error: 'server error' });
  }
});

// ---------------- LOGIN ----------------
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email & password required' });

    const emailNorm = email.trim().toLowerCase();
    const user = await User.findOne({ email: emailNorm });
    if (!user) return res.status(401).json({ error: 'invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'invalid credentials' });

    let token;
    try {
      token = signToken({ id: user._id, email: user.email });
    } catch (e) {
      console.error('login: JWT secret not configured');
      return res.status(500).json({ error: 'server configuration error' });
    }

    // Return token + basic user info (no sensitive fields)
    return res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ error: 'server error' });
  }
});

// ---------------- SEND OTP ----------------
router.post('/send-otp', async (req, res) => {
  try {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ error: 'email required' });

    const emailNorm = email.trim().toLowerCase();
    const user = await User.findOne({ email: emailNorm });
    if (!user) return res.status(404).json({ error: 'user not found' });

    // Prevent spamming: if there is an unexpired OTP, refuse quickly.
    if (user.resetOtpExpires && new Date() < user.resetOtpExpires) {
      return res.status(429).json({ error: 'OTP already requested. Please wait before requesting again.' });
    }

    // Generate OTP (6 digits)
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = await bcrypt.hash(otp, SALT_ROUNDS);
    const expireAt = new Date(Date.now() + OTP_TTL_MIN * 60 * 1000);

    user.resetOtpHash = otpHash;
    user.resetOtpExpires = expireAt;
    await user.save();

    // Log OTP for dev; attempt to email but do not fail if mail fails
    console.log(`DEV OTP for ${emailNorm}: ${otp} (expires ${expireAt.toISOString()})`);

    const subject = 'Your IMS password reset code';
    const text = `Your OTP code: ${otp}\nIt expires in ${OTP_TTL_MIN} minutes.`;
    const html = `<p>Your OTP code: <strong>${otp}</strong></p><p>Expires in ${OTP_TTL_MIN} minutes.</p>`;

    try {
      const info = await trySendMail({ to: emailNorm, subject, text, html });
      if (info) console.log('send-otp mail info:', info.messageId || info.response || info);
    } catch (mailErr) {
      console.warn('send-otp mail attempt failed (continuing):', mailErr && mailErr.message ? mailErr.message : mailErr);
    }

    return res.json({ ok: true, message: 'OTP generated (check server logs or email)' });
  } catch (err) {
    console.error('send-otp error:', err && err.stack ? err.stack : err);
    return res.status(500).json({ error: 'server error' });
  }
});

// ---------------- VERIFY OTP ----------------
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body || {};
    if (!email || !otp) return res.status(400).json({ error: 'email & otp required' });

    const emailNorm = email.trim().toLowerCase();
    const user = await User.findOne({ email: emailNorm });
    if (!user || !user.resetOtpHash || !user.resetOtpExpires) {
      return res.status(400).json({ error: 'no otp requested for this user' });
    }

    if (new Date() > user.resetOtpExpires) {
      // consume/clear OTP on expiry
      user.resetOtpHash = undefined;
      user.resetOtpExpires = undefined;
      await user.save();
      return res.status(400).json({ error: 'otp expired' });
    }

    const ok = await bcrypt.compare(otp.toString(), user.resetOtpHash);
    if (!ok) return res.status(400).json({ error: 'invalid otp' });

    // If updating password
    if (newPassword) {
      if (typeof newPassword !== 'string' || newPassword.length < 6) {
        return res.status(400).json({ error: 'newPassword must be at least 6 characters' });
      }
      user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
      user.resetOtpHash = undefined;
      user.resetOtpExpires = undefined;
      await user.save();
      return res.json({ ok: true, message: 'password updated' });
    }

    // Otherwise return a short-lived token and consume the OTP
    let shortToken;
    try {
      shortToken = signToken({ id: user._id, email: user.email }, { expiresIn: '15m' });
    } catch (e) {
      console.error('verify-otp: JWT secret not configured');
      return res.status(500).json({ error: 'server configuration error' });
    }

    user.resetOtpHash = undefined;
    user.resetOtpExpires = undefined;
    await user.save();

    return res.json({ ok: true, token: shortToken });
  } catch (err) {
    console.error('verify-otp error:', err && err.stack ? err.stack : err);
    return res.status(500).json({ error: 'server error' });
  }
});

// ---------------- ME ----------------
router.get('/me', requireAuth(), async (req, res) => {
  // requireAuth middleware attaches req.user and already excludes sensitive fields
  res.json(req.user);
});

module.exports = router;
