import React from 'react';
import { NavLink } from 'react-router-dom';

export default function Sidebar({ user }) {
  return (
    <aside className='w-64 bg-white border-r min-h-screen'>
      <div className='p-4 text-xl font-bold'>IMS</div>
      <nav className='p-4'>
        <ul className='space-y-2'>

          <li>
            <NavLink to='/' className='block p-2 rounded hover:bg-gray-100'>
              Dashboard
            </NavLink>
          </li>

          <li>
            <NavLink to='/products' className='block p-2 rounded hover:bg-gray-100'>
              Products
            </NavLink>
          </li>

          <li>
            <NavLink to='/receipts' className='block p-2 rounded hover:bg-gray-100'>
              Receipts
            </NavLink>
          </li>

          <li>
            <NavLink to='/adjustments' className='block p-2 rounded hover:bg-gray-100'>
              Adjustments
            </NavLink>
          </li>

          <li>
            <NavLink to='/warehouses' className='block p-2 rounded hover:bg-gray-100'>
              Warehouses
            </NavLink>
          </li>

          {/* ADMIN PAGE ONLY FOR ADMINS */}
          {user?.role === 'admin' && (
            <li>
              <NavLink to='/admin' className='block p-2 rounded hover:bg-gray-100'>
                Admin
              </NavLink>
            </li>
          )}

        </ul>
      </nav>
    </aside>
  );
}
