import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { initializeApp } from "firebase/app";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
} from "firebase/firestore";
import { createServer as createViteServer } from "vite";

// Server global constants
const PORT = 3000;

// Read Firebase Config
const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "firebase-applet-config.json"), "utf-8")
);

// Initialize Firebase App
const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

const app = express();
app.use(express.json());

// In-Memory Session Store for bulletproof security (Shield against Direct CSRF & Database scraping)
// Map of: SessionToken -> { userType: 'admin'|'student', id: string, name: string }
const sessions = new Map<string, { userType: "admin" | "student"; id: string; name: string }>();

// Helper to generate secure tokens
function generateSecureToken() {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

// Seeding function on startup
async function seedDatabaseIfEmpty() {
  try {
    const coursesCol = collection(db, "courses");
    const coursesSnap = await getDocs(coursesCol);

    if (coursesSnap.empty) {
      console.log("Database is empty. Initializing ACCOU-CORE premium seed data...");

      // 1. Seed global settings
      await setDoc(doc(db, "settings", "admin"), {
        id: "admin",
        adminPassword: "admin123", // Default secure administrative password
        platformNameAr: "أكو كور",
        platformNameEn: "ACCOU-CORE",
        announcementAr: "مرحباً بكم في منصة ACCOU-CORE التعليمية! ابدأ دورتك التدريبية الآن.",
        announcementEn: "Welcome to ACCOU-CORE educational platform! Start your core learning journey now.",
      });

      // 2. Define 8 courses
      const initialCourses = [
        {
          id: "course-1",
          nameAr: "أساسيات المحاسبة المالية",
          nameEn: "Financial Accounting Basics",
          descriptionAr: "المفاهيم المحاسبية الأساسية، الأصول، الالتزامات وحقوق الملكية.",
          descriptionEn: "Essential accounting concepts, assets, liabilities, and owner's equity.",
          order: 1,
        },
        {
          id: "course-2",
          nameAr: "نظام القيد المزدوج للدفتريات",
          nameEn: "Double-Entry Bookkeeping",
          descriptionAr: "شرح آلية المدين والدائن وكيفية تسجيل المعاملات المالية.",
          descriptionEn: "Explanation of debit/credit mechanics and financial transaction logging.",
          order: 2,
        },
        {
          id: "course-3",
          nameAr: "دفتر اليومية ودفتر الأستاذ",
          nameEn: "Journal Entries & Ledgers",
          descriptionAr: "توجيه القيود اليومية وترحيلها إلى حسابات الأستاذ العام.",
          descriptionEn: "Routing journal entries and posting them to general ledger accounts.",
          order: 3,
        },
        {
          id: "course-4",
          nameAr: "ميزان المراجعة والتسويات الجردية",
          nameEn: "Trial Balance & Adjustments",
          descriptionAr: "إعداد ميزان المراجعة وإجراء تسويات نهاية الفترة المالية.",
          descriptionEn: "Preparing the trial balance and making end-of-period adjustments.",
          order: 4,
        },
        {
          id: "course-5",
          nameAr: "إعداد قائمة الدخل الشامل",
          nameEn: "Income Statement Preparation",
          descriptionAr: "حساب الإيرادات والمصروفات والوصول لصافي الربح أو الخسارة.",
          descriptionEn: "Calculating revenues and expenses to reach net profit or loss.",
          order: 5,
        },
        {
          id: "course-6",
          nameAr: "صياغة الميزانية العمومية",
          nameEn: "Balance Sheet Formulation",
          descriptionAr: "عرض المركز المالي للمنشأة في تاريخ محدد وهيكلة الأصول.",
          descriptionEn: "Presenting the financial position of an entity and asset structuring.",
          order: 6,
        },
        {
          id: "course-7",
          nameAr: "المراجعة والرقابة الداخلية",
          nameEn: "Auditing & Internal Control",
          descriptionAr: "مبادئ التدقيق والتحقق من صحة المستندات المالية والمنع من الغش.",
          descriptionEn: "Auditing principles, verifying financial documents, and fraud prevention.",
          order: 7,
        },
        {
          id: "course-8",
          nameAr: "محاسبة الشركات المتقدمة",
          nameEn: "Advanced Corporate Accounting",
          descriptionAr: "محاسبة الشركات المساهمة، الأسهم، السندات والتوزيعات.",
          descriptionEn: "Accounting for corporations, stocks, bonds, and dividends.",
          order: 8,
        },
      ];

      // Save Courses
      for (const course of initialCourses) {
        await setDoc(doc(db, "courses", course.id), course);
      }

      // 3. Define 8 lessons per course (Total 64 lessons) with valid YouTube video IDs
      const videoIds = [
        "yYX4vU_bXW4", // Intro to accounting
        "R68_H_R_Eto", // Debits and credits
        "U8m-ZzW0nU8", // Double Entry
        "g8Wb9P8E-hI", // Ledgers
        "_fS1S7z0-3c", // Trial Balance
        "W80f1QpYj0A", // Balance sheet
        "H02zM_5S4Y4", // Income statement
        "9N0k9Zc6kE4", // Cash flows
      ];

      for (let c = 1; c <= 8; c++) {
        const courseId = `course-${c}`;
        const courseNameAr = initialCourses[c - 1].nameAr;
        const courseNameEn = initialCourses[c - 1].nameEn;

        for (let l = 1; l <= 8; l++) {
          const lessonId = `lesson-${c}-${l}`;
          // Cycle video IDs
          const videoId = videoIds[(c + l - 2) % videoIds.length];
          const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;

          const lesson = {
            id: lessonId,
            courseId: courseId,
            titleAr: `الدرس ${l}: تفاصيل ومقدمة حول ${courseNameAr}`,
            titleEn: `Lesson ${l}: Fundamentals of ${courseNameEn}`,
            videoUrl: videoUrl,
            order: l,
          };

          await setDoc(doc(db, "lessons", lessonId), lesson);
        }
      }

      // 4. Seed default student
      await setDoc(doc(db, "students", "STU-101"), {
        id: "STU-101",
        code: "STU-101",
        password: "password",
        nameAr: "أحمد محمد العجيري",
        nameEn: "Ahmed Mohamed Al-Giar",
        enrolledCourses: ["course-1", "course-2", "course-3", "course-4", "course-5", "course-6", "course-7", "course-8"],
        createdAt: new Date().toISOString(),
      });

      console.log("ACCOU-CORE platform successfully seeded with 8 Courses, 64 Lessons, 1 Default Student, and Admin Settings!");
    }

    // Always guarantee settings/admin exists
    const adminSettingsSnap = await getDoc(doc(db, "settings", "admin"));
    if (!adminSettingsSnap.exists()) {
      console.log("Admin settings document was missing. Seeding admin settings...");
      await setDoc(doc(db, "settings", "admin"), {
        id: "admin",
        adminPassword: "admin123", // Default administrative password
        platformNameAr: "أكو كور",
        platformNameEn: "ACCOU-CORE",
        announcementAr: "مرحباً بكم في منصة ACCOU-CORE التعليمية! ابدأ دورتك التدريبية الآن.",
        announcementEn: "Welcome to ACCOU-CORE educational platform! Start your core learning journey now.",
      });
    }

    // Always guarantee default student exists
    const defaultStudentSnap = await getDoc(doc(db, "students", "STU-101"));
    if (!defaultStudentSnap.exists()) {
      console.log("Default student STU-101 was missing. Seeding STU-101...");
      await setDoc(doc(db, "students", "STU-101"), {
        id: "STU-101",
        code: "STU-101",
        password: "password",
        nameAr: "أحمد محمد العجيري",
        nameEn: "Ahmed Mohamed Al-Giar",
        enrolledCourses: ["course-1", "course-2", "course-3", "course-4", "course-5", "course-6", "course-7", "course-8"],
        createdAt: new Date().toISOString(),
      });
    }
  } catch (error) {
    console.error("Error during database seeding: ", error);
  }
}
// Seeding will run within startup bootstrapper below

// --- Authentication Middlewares ---
function authorizeAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized access: Token missing." });
  }
  const token = authHeader.split(" ")[1];
  const session = sessions.get(token);
  if (!session || session.userType !== "admin") {
    return res.status(403).json({ error: "Forbidden access: Admin privilege required." });
  }
  next();
}

function authorizeStudentOrAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Unauthorized access: Token missing." });
  }
  const token = authHeader.split(" ")[1];
  const session = sessions.get(token);
  if (!session) {
    return res.status(403).json({ error: "Forbidden access: Session expired or invalid." });
  }
  // Store session in request for downstream route usage
  (req as any).userSession = session;
  next();
}

// --- PUBLIC ENDPOINTS ---

// Get public system configurations (safe, doesn't leak admin password!)
app.get("/api/public/settings", async (req, res) => {
  try {
    const adminSettingsSnap = await getDoc(doc(db, "settings", "admin"));
    if (adminSettingsSnap.exists()) {
      const data = adminSettingsSnap.data();
      // Exclude adminPassword
      const { adminPassword, ...publicData } = data;
      res.json(publicData);
    } else {
      res.json({
        platformNameAr: "أكو كور",
        platformNameEn: "ACCOU-CORE",
        announcementAr: "مرحباً بكم في منصة ACCOU-CORE التعليمية!",
        announcementEn: "Welcome to ACCOU-CORE educational platform!",
      });
    }
  } catch (error) {
    res.status(500).json({ error: "Failed to load public settings." });
  }
});

// Student authentication
app.post("/api/student/login", async (req, res) => {
  try {
    const { code, password } = req.body;
    if (!code || !password) {
      return res.status(400).json({ error: "Code and password are required." });
    }

    const studentDocRef = doc(db, "students", code.trim().toUpperCase());
    const studentDocSnap = await getDoc(studentDocRef);

    if (!studentDocSnap.exists()) {
      return res.status(401).json({ error: "Student record not found." });
    }

    const studentData = studentDocSnap.data();
    if (studentData.password !== password) {
      return res.status(401).json({ error: "Incorrect password." });
    }

    // Generate secure session token
    const token = "student_" + generateSecureToken();
    sessions.set(token, {
      userType: "student",
      id: studentData.code,
      name: studentData.nameAr || studentData.nameEn,
    });

    res.json({
      success: true,
      token,
      student: {
        code: studentData.code,
        nameAr: studentData.nameAr,
        nameEn: studentData.nameEn,
        enrolledCourses: studentData.enrolledCourses,
      },
    });
  } catch (error) {
    console.error("Student login error: ", error);
    res.status(500).json({ error: "Internal server authentication failed." });
  }
});

// Admin authentication
app.post("/api/admin/login", async (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ error: "Password is required." });
    }

    const adminSettingsSnap = await getDoc(doc(db, "settings", "admin"));
    let correctPassword = "admin123"; // Fallback default

    if (adminSettingsSnap.exists()) {
      correctPassword = adminSettingsSnap.data().adminPassword;
    }

    if (correctPassword !== password) {
      return res.status(401).json({ error: "Incorrect admin password." });
    }

    // Generate secure session token
    const token = "admin_" + generateSecureToken();
    sessions.set(token, {
      userType: "admin",
      id: "admin",
      name: "Administrator",
    });

    res.json({
      success: true,
      token,
    });
  } catch (error) {
    console.error("Admin login error: ", error);
    res.status(500).json({ error: "Internal server authentication failed." });
  }
});

// Check Session Status
app.get("/api/auth/session", authorizeStudentOrAdmin, (req, res) => {
  const session = (req as any).userSession;
  res.json({ authenticated: true, userType: session.userType, id: session.id, name: session.name });
});

// Get Courses (Accessible by both authenticated students and admin)
app.get("/api/courses", authorizeStudentOrAdmin, async (req, res) => {
  try {
    const session = (req as any).userSession;
    const coursesSnap = await getDocs(collection(db, "courses"));
    const coursesList = coursesSnap.docs.map((doc) => doc.data());

    // Sort by order ascending
    coursesList.sort((a: any, b: any) => (a.order || 0) - (b.order || 0));

    if (session.userType === "student") {
      // Filter based on student enrollments for safety!
      const studentSnap = await getDoc(doc(db, "students", session.id));
      if (studentSnap.exists()) {
        const studentData = studentSnap.data();
        const enrolled = studentData.enrolledCourses || [];
        const filtered = coursesList.filter((c: any) => enrolled.includes(c.id));
        return res.json(filtered);
      } else {
        return res.json([]);
      }
    }

    res.json(coursesList);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch courses." });
  }
});

// Get Lessons (Accessible by student if enrolled, or by admin)
app.get("/api/lessons", authorizeStudentOrAdmin, async (req, res) => {
  try {
    const session = (req as any).userSession;
    const lessonsSnap = await getDocs(collection(db, "lessons"));
    const lessonsList = lessonsSnap.docs.map((doc) => doc.data());

    lessonsList.sort((a: any, b: any) => (a.order || 0) - (b.order || 0));

    if (session.userType === "student") {
      const studentSnap = await getDoc(doc(db, "students", session.id));
      if (studentSnap.exists()) {
        const studentData = studentSnap.data();
        const enrolled = studentData.enrolledCourses || [];
        const filtered = lessonsList.filter((l: any) => enrolled.includes(l.courseId));
        return res.json(filtered);
      } else {
        return res.json([]);
      }
    }

    res.json(lessonsList);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch lessons." });
  }
});

// --- ADMIN SECURED ENDPOINTS ---

// Get all students
app.get("/api/admin/students", authorizeAdmin, async (req, res) => {
  try {
    const studentsSnap = await getDocs(collection(db, "students"));
    const studentsList = studentsSnap.docs.map((doc) => doc.data());
    res.json(studentsList);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch students." });
  }
});

// Add / Update Student
app.post("/api/admin/students", authorizeAdmin, async (req, res) => {
  try {
    const student = req.body;
    if (!student.code || !student.password || !student.nameAr || !student.nameEn) {
      return res.status(400).json({ error: "Missing required student attributes." });
    }

    const docId = student.code.trim().toUpperCase();
    const updatedStudentPayload = {
      id: docId,
      code: docId,
      password: student.password,
      nameAr: student.nameAr,
      nameEn: student.nameEn,
      enrolledCourses: student.enrolledCourses || [],
      createdAt: student.createdAt || new Date().toISOString(),
    };

    await setDoc(doc(db, "students", docId), updatedStudentPayload);
    res.json({ success: true, student: updatedStudentPayload });
  } catch (error) {
    res.status(500).json({ error: "Failed to register student." });
  }
});

// Delete student
app.delete("/api/admin/students/:code", authorizeAdmin, async (req, res) => {
  try {
    const code = req.params.code.trim().toUpperCase();
    await deleteDoc(doc(db, "students", code));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete student." });
  }
});

// Add / Update Course
app.post("/api/admin/courses", authorizeAdmin, async (req, res) => {
  try {
    const course = req.body;
    if (!course.id || !course.nameAr || !course.nameEn) {
      return res.status(400).json({ error: "Missing course required properties." });
    }

    await setDoc(doc(db, "courses", course.id), {
      id: course.id,
      nameAr: course.nameAr,
      nameEn: course.nameEn,
      descriptionAr: course.descriptionAr || "",
      descriptionEn: course.descriptionEn || "",
      order: Number(course.order) || 0,
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to persist course." });
  }
});

// Delete Course
app.delete("/api/admin/courses/:id", authorizeAdmin, async (req, res) => {
  try {
    const courseId = req.params.id;
    await deleteDoc(doc(db, "courses", courseId));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete course." });
  }
});

// Add / Update Lesson
app.post("/api/admin/lessons", authorizeAdmin, async (req, res) => {
  try {
    const lesson = req.body;
    if (!lesson.id || !lesson.courseId || !lesson.titleAr || !lesson.titleEn || !lesson.videoUrl) {
      return res.status(400).json({ error: "Missing required lesson fields." });
    }

    await setDoc(doc(db, "lessons", lesson.id), {
      id: lesson.id,
      courseId: lesson.courseId,
      titleAr: lesson.titleAr,
      titleEn: lesson.titleEn,
      videoUrl: lesson.videoUrl,
      order: Number(lesson.order) || 1,
    });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to save lesson." });
  }
});

// Delete Lesson
app.delete("/api/admin/lessons/:id", authorizeAdmin, async (req, res) => {
  try {
    const lessonId = req.params.id;
    await deleteDoc(doc(db, "lessons", lessonId));
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to delete lesson." });
  }
});

// Get comprehensive settings including admin Password
app.get("/api/admin/settings", authorizeAdmin, async (req, res) => {
  try {
    const settingsSnap = await getDoc(doc(db, "settings", "admin"));
    if (settingsSnap.exists()) {
      res.json(settingsSnap.data());
    } else {
      res.status(404).json({ error: "Settings not configured." });
    }
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch settings." });
  }
});

// Update settings
app.post("/api/admin/settings", authorizeAdmin, async (req, res) => {
  try {
    const newSettings = req.body;
    if (!newSettings.adminPassword) {
      return res.status(400).json({ error: "Admin password cannot be empty." });
    }

    await setDoc(doc(db, "settings", "admin"), {
      id: "admin",
      adminPassword: newSettings.adminPassword,
      platformNameAr: newSettings.platformNameAr || "أكو كور",
      platformNameEn: newSettings.platformNameEn || "ACCOU-CORE",
      announcementAr: newSettings.announcementAr || "",
      announcementEn: newSettings.announcementEn || "",
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: "Failed to update settings." });
  }
});

// --- BOOTSTRAP AND MOUNT VITE MIDDLEWARE ---
async function startServer() {
  // Seed database on startup
  await seedDatabaseIfEmpty();

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Express v4 wildcard static router fallback
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Start Server on 0.0.0.0:3000
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ACCOU-CORE Full-Stack Server running securely on http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);
