import React, { useEffect, useState } from "react";
import { apiUrl } from "../../api/apiUrl";

const UsersAdmin = () => {
  const [users, setUsers] = useState<any[]>([]);
  const token = localStorage.getItem("token");

  const loadUsers = async () => {
    const res = await fetch(apiUrl("/api/auth/users"));
    const data = await res.json();
    setUsers(data);
  };

  const deleteUser = async (id: number) => {
    await fetch(apiUrl(`/api/auth/user/${id}`), {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    loadUsers();
  };

  useEffect(() => {
    loadUsers();
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold mb-5">All Users</h1>

      <div className="w-full">
        <table className="w-full block md:table bg-white shadow rounded-lg overflow-hidden">
          <thead className="hidden md:table-header-group">
            <tr className="border-b bg-gray-50 text-left">
              <th className="p-4">ID</th>
              <th className="p-4">Name</th>
              <th className="p-4">Email</th>
              <th className="p-4">City</th>
              <th className="p-4">Role</th>
              <th className="p-4 text-center">Actions</th>
            </tr>
          </thead>

          <tbody className="block md:table-row-group p-4 md:p-0">
            {users.map((u) => (
              <tr key={u.id} className="block md:table-row border border-gray-200 md:border-b text-left md:text-center mb-4 md:mb-0 rounded-lg shadow-sm md:shadow-none p-4 md:p-0 relative">
                <td className="p-2 md:p-4 block md:table-cell before:content-['ID:'] before:mr-2 before:font-bold md:before:content-none border-b md:border-none text-sm text-gray-500 md:text-gray-800">{u.id}</td>
                <td className="p-2 md:p-4 block md:table-cell before:content-['Name:'] before:mr-2 before:font-bold md:before:content-none border-b md:border-none font-semibold text-gray-900 md:font-normal">{u.name}</td>
                <td className="p-2 md:p-4 block md:table-cell before:content-['Email:'] before:mr-2 before:font-bold md:before:content-none border-b md:border-none text-blue-600 md:text-gray-800">{u.email}</td>
                <td className="p-2 md:p-4 block md:table-cell before:content-['City:'] before:mr-2 before:font-bold md:before:content-none border-b md:border-none">{u.city}</td>
                <td className="p-2 md:p-4 block md:table-cell before:content-['Role:'] before:mr-2 before:font-bold md:before:content-none">
                  <span className={`px-2 py-1 text-xs rounded-full ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-700'}`}>
                    {u.role}
                  </span>
                </td>

                <td className="p-2 md:p-4 flex md:table-cell gap-4 justify-start md:justify-center mt-2 md:mt-0 pt-2 md:pt-4">
                  <button
                    onClick={() => deleteUser(u.id)}
                    className="bg-red-50 text-red-600 font-bold px-4 py-1.5 rounded hover:bg-red-100 transition w-full md:w-auto"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default UsersAdmin;
