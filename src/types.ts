export interface Course {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  order: number;
}

export interface Lesson {
  id: string;
  courseId: string;
  titleAr: string;
  titleEn: string;
  videoUrl: string; // YouTube URL or ID
  order: number; // 1 to 8
}

export interface Student {
  id: string; // same as code
  code: string;
  password: string;
  nameAr: string;
  nameEn: string;
  enrolledCourses: string[]; // Course IDs
  createdAt: string;
}

export interface Settings {
  id: string; // "admin"
  adminPassword?: string;
  platformNameAr: string;
  platformNameEn: string;
  announcementAr: string;
  announcementEn: string;
}

export type Language = "ar" | "en";

export const translations = {
  en: {
    platformName: "ACCOU-CORE",
    slogan: "Advanced Core Educational Platform",
    studentLogin: "Student Login",
    adminLogin: "Admin Portal",
    studentCode: "Student Code",
    password: "Password",
    enterCode: "Enter your student code (e.g., ST-101)",
    enterPassword: "Enter password",
    login: "Log In",
    loggingIn: "Logging in...",
    logout: "Log Out",
    adminDashboard: "Admin Control Center",
    studentDashboard: "Student Portal",
    arabic: "العربية",
    english: "English",
    errorLogin: "Invalid login credentials. Please try again.",
    lockedOut: "Too many failed attempts. Locked for {time}s.",
    courses: "Courses",
    lessons: "Lessons",
    students: "Students",
    settings: "Settings",
    courseDetails: "Course Details",
    noLessons: "No lessons available in this course.",
    youtubePlayer: "Custom Secure Player",
    playVideo: "Play Video",
    totalCourses: "Total Courses",
    totalStudents: "Total Students",
    totalLessons: "Total Lessons",
    actions: "Actions",
    addStudent: "Register New Student",
    studentNameAr: "Student Name (Arabic)",
    studentNameEn: "Student Name (English)",
    studentCodeLabel: "Unique Student Code",
    save: "Save Changes",
    delete: "Delete",
    cancel: "Cancel",
    confirmDelete: "Are you sure you want to delete this?",
    success: "Operation completed successfully!",
    error: "An error occurred. Please try again.",
    changeCourseName: "Edit Course Name",
    addLesson: "Add New Lesson",
    courseArName: "Course Name (Arabic)",
    courseEnName: "Course Name (English)",
    lessonArTitle: "Lesson Title (Arabic)",
    lessonEnTitle: "Lesson Title (English)",
    youtubeUrl: "YouTube Link / Video ID",
    videoPlayerTitle: "Custom Media Player",
    courseEnrollment: "Course Access Control",
    selectAll: "Select All",
    deselectAll: "Deselect All",
    unauthorized: "Unauthorized Access Detected",
    adminPasswordLabel: "Admin Portal Password",
    announcementArLabel: "Announcement Banner (Arabic)",
    announcementEnLabel: "Announcement Banner (English)",
    platformNameArLabel: "Platform Display Name (Arabic)",
    platformNameEnLabel: "Platform Display Name (English)",
    adminLockTitle: "Security Screen Lock",
    adminLockDesc: "Please enter the system administrator password to gain entry.",
    enterAdminPass: "Enter admin password",
    addCourse: "Add Course",
    edit: "Edit",
    backToDashboard: "Back to Dashboard",
    noAccessCourse: "You do not have permission to view this course.",
    welcome: "Welcome",
    announcements: "Important Notice",
    searchStudent: "Search students by name or code...",
    allCourses: "All Registered Courses",
    completed: "Completed",
    notCompleted: "Mark as Completed",
    progress: "Your Learning Progress",
    studentPortalDesc: "Access your enrolled courses and interactive video lessons.",
    themeSetting: "Platform Aesthetics",
    securityStatus: "System Integrity",
    vulnerabilityShield: "Vulnerability Shield: Active",
    secureBackend: "Backend Server Firewall: Active",
    bruteForceProtection: "Anti-Brute Force Protection: Engaged",
    lessonOrder: "Lesson Position (1-8)"
  },
  ar: {
    platformName: "ACCOU-CORE",
    slogan: "المنصة التعليمية المتطورة لتأسيس المحاسبة",
    studentLogin: "بوابة الطالب",
    adminLogin: "بوابة الإدارة",
    studentCode: "كود الطالب",
    password: "كلمة المرور",
    enterCode: "أدخل كود الطالب الخاص بك (مثال: ST-101)",
    enterPassword: "أدخل كلمة المرور",
    login: "تسجيل الدخول",
    loggingIn: "جاري التحقق...",
    logout: "تسجيل الخروج",
    adminDashboard: "لوحة التحكم الإدارية",
    studentDashboard: "لوحة الطالب",
    arabic: "العربية",
    english: "English",
    errorLogin: "بيانات الاعتماد غير صالحة. يرجى المحاولة مرة أخرى.",
    lockedOut: "محاولات خاطئة كثيرة. تم القفل لمدة {time} ثانية.",
    courses: "الدورات الدراسية",
    lessons: "الدروس المتاحة",
    students: "قائمة الطلاب",
    settings: "إعدادات المنصة",
    courseDetails: "تفاصيل الدورة",
    noLessons: "لا توجد دروس مضافة في هذه الدورة بعد.",
    youtubePlayer: "المشغل الآمن المطور",
    playVideo: "عرض الدرس",
    totalCourses: "إجمالي الدورات",
    totalStudents: "إجمالي الطلاب",
    totalLessons: "إجمالي الدروس",
    actions: "الإجراءات",
    addStudent: "تسجيل طالب جديد",
    studentNameAr: "اسم الطالب (بالعربية)",
    studentNameEn: "اسم الطالب (بالإنجليزية)",
    studentCodeLabel: "كود الطالب الفريد",
    save: "حفظ التغييرات",
    delete: "حذف",
    cancel: "إلغاء",
    confirmDelete: "هل أنت متأكد من عملية الحذف؟",
    success: "تمت العملية بنجاح!",
    error: "حدث خطأ ما. يرجى المحاولة مرة أخرى.",
    changeCourseName: "تعديل اسم الدورة",
    addLesson: "إضافة درس جديد",
    courseArName: "اسم الدورة (بالعربية)",
    courseEnName: "اسم الدورة (بالإنجليزية)",
    lessonArTitle: "عنوان الدرس (بالعربية)",
    lessonEnTitle: "عنوان الدرس (بالإنجليزية)",
    youtubeUrl: "رابط يوتيوب أو رمز الفيديو",
    videoPlayerTitle: "مشغل الوسائط المتطور",
    courseEnrollment: "التحكم في صلاحيات الوصول",
    selectAll: "تحديد الكل",
    deselectAll: "إلغاء تحديد الكل",
    unauthorized: "تم رصد محاولة وصول غير مصرح بها",
    adminPasswordLabel: "كلمة مرور بوابة الإدارة",
    announcementArLabel: "شريط الإعلانات (بالعربية)",
    announcementEnLabel: "شريط الإعلانات (بالإنجليزية)",
    platformNameArLabel: "اسم المنصة (بالعربية)",
    platformNameEnLabel: "اسم المنصة (بالإنجليزية)",
    adminLockTitle: "شاشة القفل والحماية",
    adminLockDesc: "يرجى إدخال كلمة مرور مدير النظام المصرح له للولوج.",
    enterAdminPass: "أدخل كلمة مرور المسؤول",
    addCourse: "إضافة دورة",
    edit: "تعديل",
    backToDashboard: "العودة للرئيسية",
    noAccessCourse: "ليس لديك صلاحية الوصول إلى هذه الدورة.",
    welcome: "مرحباً بك",
    announcements: "إعلان هام",
    searchStudent: "البحث عن الطلاب بالاسم أو الكود...",
    allCourses: "جميع المقررات الدراسية",
    completed: "مكتمل",
    notCompleted: "تحديد كمكتمل",
    progress: "مستوى تقدمك الدراسي",
    studentPortalDesc: "تصفح دوراتك المسجلة وابدأ في مشاهدة الدروس التفاعلية.",
    themeSetting: "جماليات ومظهر المنصة",
    securityStatus: "حالة أمان النظام",
    vulnerabilityShield: "درع الثغرات الأمنية: نشط",
    secureBackend: "جدار حماية الخادم الخلفي: نشط",
    bruteForceProtection: "نظام منع الهجمات التكرارية: فعال",
    lessonOrder: "رقم الدرس وترتيبه (1-8)"
  }
};
