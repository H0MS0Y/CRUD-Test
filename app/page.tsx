'use client';

import React, { useState, useEffect, FormEvent, ChangeEvent } from 'react';
// FIX: แก้ไขเส้นทาง Relative Path เป็น '../../lib/firebase' (หรือ './lib/firebase' ขึ้นอยู่กับโครงสร้าง)
// ในกรณีที่ Next.js App Router โครงสร้างมาตรฐานคือ app/page.tsx อยู่ใน Root
// แต่ถ้ามี src/ โค้ดจะอยู่ที่ src/app/page.tsx 
// เราจะลองใช้ '../lib/firebase' อีกครั้ง แต่ถ้าไม่ได้ให้ลองใช้ Alias (@/lib/firebase)
// เนื่องจากเราไม่ทราบโครงสร้างที่แน่ชัด เราจะย้อนกลับไปใช้ Alias เพื่อให้โค้ดทำงานได้ในสภาพแวดล้อมจริง
import { db } from '../lib/firebase';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot } from 'firebase/firestore';

// กำหนด Interface สำหรับโครงสร้างข้อมูล User
interface User {
  id: string;
  name: string;
  email: string;
}

// กำหนด Interface สำหรับข้อมูลที่ส่งไปยัง Firestore (ไม่รวม ID)
interface UserPayload {
  name: string;
  email: string;
}

// กำหนด Type สำหรับ State ของฟอร์ม
interface FormState {
  name: string;
  email: string;
}

const initialFormState: FormState = {
  name: '',
  email: '',
};

export default function HomePage() {
  const [users, setUsers] = useState<User[]>([]);
  const [formState, setFormState] = useState<FormState>(initialFormState);
  const [editingId, setEditingId] = useState<string | null>(null); // ID ของเอกสารที่กำลังแก้ไข

  // Destructure state
  const { name, email } = formState;

  // Handler สำหรับการเปลี่ยนแปลงค่าใน input fields
  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormState(prev => ({ ...prev, [name]: value }));
  };

  // 1. READ (ดึงข้อมูลแบบ Real-time)
  useEffect(() => {
    const usersCollection = collection(db, 'users');

    // ใช้ onSnapshot เพื่อดึงข้อมูลแบบ Real-time และฟังการเปลี่ยนแปลง
    const unsubscribe = onSnapshot(usersCollection, (snapshot) => {
      const usersData: User[] = snapshot.docs.map(doc => ({
        id: doc.id,
        // ใช้ Type Assertion เพื่อบอก TypeScript ว่าข้อมูลที่ได้มีโครงสร้าง UserPayload
        ...(doc.data() as UserPayload)
      }));
      setUsers(usersData);
    });

    // Clean up function: ยกเลิกการ subscribe เมื่อ component ถูก unmount
    return () => unsubscribe();
  }, []);

  // 2. CREATE / UPDATE
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Basic form validation 
    if (!name.trim() || !email.trim()) {
      console.error('Validation Error: Both name and email are required.');
      return;
    }

    const payload: UserPayload = { name, email };

    try {
      if (editingId) {
        // UPDATE
        const userDoc = doc(db, 'users', editingId);
        // Cast payload เป็น any เพื่อแก้ปัญหา Type Compatibility กับ Firestore SDK
        await updateDoc(userDoc, payload as any);
      } else {
        // CREATE
        // Cast payload เป็น any เพื่อแก้ปัญหา Type Compatibility กับ Firestore SDK
        await addDoc(collection(db, 'users'), payload as any);
      }
      // Clear Form State
      setFormState(initialFormState);
      setEditingId(null);
    } catch (error) {
      console.error("Error performing CRUD operation: ", error);
    }
  };

  // 3. DELETE
  const handleDelete = async (id: string) => {
    // ใน Production ควรใช้ Modal ยืนยัน
    try {
      const userDoc = doc(db, 'users', id);
      await deleteDoc(userDoc);
    } catch (error) {
      console.error("Error deleting document: ", error);
    }
  };

  // เตรียมข้อมูลสำหรับแก้ไข
  const handleEdit = (user: User) => {
    setEditingId(user.id);
    setFormState({ name: user.name, email: user.email });
  };

  // ฟังก์ชันยกเลิกการแก้ไข
  const handleCancelEdit = () => {
    setEditingId(null);
    setFormState(initialFormState);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8 font-sans">
      <div className="max-w-4xl mx-auto bg-white shadow-xl rounded-xl p-6 md:p-10">
        <h1 className="text-3xl font-extrabold text-center text-indigo-700 mb-8 tracking-tight">
          ระบบจัดการผู้ใช้ CRUD (Next.js + Firestore)
        </h1>

        {/* ฟอร์มสำหรับเพิ่ม/แก้ไขข้อมูล */}
        <div className="mb-10 p-6 border-2 border-dashed border-indigo-300 rounded-xl bg-indigo-50">
          <h2 className="text-xl font-bold mb-4 text-indigo-800">
            {editingId ? '✏️ แก้ไขข้อมูลผู้ใช้' : '➕ เพิ่มผู้ใช้ใหม่'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              name="name"
              value={name}
              onChange={handleInputChange}
              placeholder="ชื่อ (Name)"
              required
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 shadow-inner"
            />
            <input
              type="email"
              name="email"
              value={email}
              onChange={handleInputChange}
              placeholder="อีเมล (Email)"
              required
              className="w-full p-3 border border-gray-300 rounded-lg focus:ring-indigo-500 focus:border-indigo-500 transition duration-150 shadow-inner"
            />
            <div className="flex space-x-4">
              <button
                type="submit"
                className={`flex-1 p-3 text-white font-semibold rounded-lg shadow-lg transition duration-200 ease-in-out transform hover:scale-[1.02] ${editingId ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
              >
                {editingId ? '💾 บันทึกการแก้ไข' : '✅ เพิ่มข้อมูล'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="p-3 bg-gray-500 text-white font-semibold rounded-lg shadow-lg hover:bg-gray-600 transition duration-200 ease-in-out transform hover:scale-[1.02]"
                >
                  ❌ ยกเลิก
                </button>
              )}
            </div>
          </form>
        </div>

        {/* ส่วนแสดงรายการข้อมูล (Read) */}
        <h2 className="text-2xl font-bold mb-6 text-gray-800 border-b-2 border-indigo-400 pb-2">
          📃 รายการผู้ใช้ทั้งหมด ({users.length} รายการ)
        </h2>

        {users.length === 0 ? (
          <p className="text-center text-gray-500 py-8 italic">
            ยังไม่มีข้อมูลผู้ใช้ในระบบ กรุณาเพิ่มข้อมูลใหม่
          </p>
        ) : (
          <div className="space-y-3">
            {users.map((user) => (
              <div
                key={user.id}
                className={`p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center shadow-md transition duration-200 border-l-4 ${editingId === user.id
                  ? 'bg-yellow-50 border-yellow-600'
                  : 'bg-white hover:bg-gray-50 border-indigo-500'
                  }`}
              >
                <div className="flex-1 min-w-0 mb-2 sm:mb-0">
                  <p className="font-mono text-xs text-gray-400 truncate">
                    <span className="mr-2">ID:</span> {user.id}
                  </p>
                  <p className="text-lg text-gray-800 font-semibold">
                    {user.name}
                  </p>
                  <p className="text-sm text-indigo-500 truncate">
                    {user.email}
                  </p>
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={() => handleEdit(user)}
                    disabled={!!editingId && editingId !== user.id}
                    className="px-4 py-2 text-sm font-medium text-white bg-green-500 rounded-lg hover:bg-green-600 disabled:opacity-50 transition duration-150 shadow-md"
                  >
                    📝 แก้ไข
                  </button>
                  <button
                    onClick={() => handleDelete(user.id)}
                    className="px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-lg hover:bg-red-600 transition duration-150 shadow-md"
                  >
                    🗑️ ลบ
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}