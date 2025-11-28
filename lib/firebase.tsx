import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { Firestore, getFirestore } from "firebase/firestore";
// import { getAuth } from "firebase/auth"; // เพิ่มเข้ามาในภายหลังหากต้องการใช้ Auth

// 1. ดึงค่า Config จาก Environment Variables ที่ปลอดภัย
const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    // measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID, // สามารถเพิ่มได้หากใช้ Google Analytics
};

// 2. ป้องกันการ Initialize ซ้ำซ้อน (สำคัญใน Next.js)
let app: FirebaseApp;
if (!getApps().length) {
    // ตรวจสอบว่ามี projectId หรือไม่ก่อน initialize
    if (!firebaseConfig.projectId) {
        console.error("Firebase Project ID is missing. Check your .env.local file.");
    }
    app = initializeApp(firebaseConfig);
} else {
    app = getApp();
}

// 3. Initialize Firestore service
const db: Firestore = getFirestore(app);

// Export instances
export { app, db };
// Note: สามารถ export getAuth(app) ได้ถ้ามีการใช้งาน Authentication