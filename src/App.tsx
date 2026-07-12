import React, { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BookOpen,
  Video,
  Users,
  Settings as SettingsIcon,
  Lock,
  Shield,
  Globe,
  LogOut,
  Plus,
  Trash2,
  Edit2,
  CheckCircle,
  TrendingUp,
  Play,
  Pause,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  Clock,
  ArrowRight,
  Search,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  Award,
  Info,
  Layers,
  ChevronRight,
  HelpCircle,
  LockKeyhole,
  Gauge,
  Sliders,
  Eye,
  EyeOff,
} from "lucide-react";
import { translations, Language, Course, Lesson, Student, Settings } from "./types";

export default function App() {
  // Locale State
  const [lang, setLang] = useState<Language>(() => {
    return (localStorage.getItem("accou_lang") as Language) || "ar";
  });

  // Authentication State
  const [user, setUser] = useState<{ userType: "admin" | "student"; id: string; name: string } | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("accou_token"));
  const [loginMode, setLoginMode] = useState<"student" | "admin">("student");

  // Lockout / Rate-limiting State for Brute Force prevention
  const [failedAttempts, setFailedAttempts] = useState<number>(() => {
    return Number(localStorage.getItem("accou_failed_attempts")) || 0;
  });
  const [lockoutTimer, setLockoutTimer] = useState<number>(() => {
    const expires = localStorage.getItem("accou_lockout_expires");
    if (expires) {
      const remaining = Math.ceil((Number(expires) - Date.now()) / 1000);
      return remaining > 0 ? remaining : 0;
    }
    return 0;
  });

  // Business Data
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [publicSettings, setPublicSettings] = useState<Settings | null>(null);
  const [fullSettings, setFullSettings] = useState<Settings | null>(null); // Admin only
  const [students, setStudents] = useState<Student[]>([]); // Admin only

  // Active selections
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<Lesson | null>(null);
  const [completedLessons, setCompletedLessons] = useState<string[]>(() => {
    return JSON.parse(localStorage.getItem("accou_completed_lessons") || "[]");
  });

  // Admin Dashboard Tabs
  const [adminTab, setAdminTab] = useState<"courses" | "lessons" | "students" | "settings">("courses");

  // Form States & Search query
  const [studentCode, setStudentCode] = useState("");
  const [studentPassword, setStudentPassword] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [searchStudentQuery, setSearchStudentQuery] = useState("");
  const [loading, setLoading] = useState(false);

  // Modals / Editors
  const [activeCourseEditor, setActiveCourseEditor] = useState<Course | null>(null);
  const [activeLessonEditor, setActiveLessonEditor] = useState<Lesson | null>(null);
  const [activeStudentEditor, setActiveStudentEditor] = useState<Student | null>(null);

  // New item forms
  const [newCourse, setNewCourse] = useState<Partial<Course>>({ id: "", nameAr: "", nameEn: "", descriptionAr: "", descriptionEn: "", order: 1 });
  const [newLesson, setNewLesson] = useState<Partial<Lesson>>({ id: "", courseId: "", titleAr: "", titleEn: "", videoUrl: "", order: 1 });
  const [newStudent, setNewStudent] = useState<Partial<Student>>({ code: "", password: "", nameAr: "", nameEn: "", enrolledCourses: [] });

  // System Toasts
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Password Visibility States
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [showEditorPassword, setShowEditorPassword] = useState(false);
  const [showSettingsPassword, setShowSettingsPassword] = useState(false);

  // Custom non-blocking delete confirmation modal state
  const [deleteConfirmation, setDeleteConfirmation] = useState<{
    type: "student" | "course" | "lesson";
    id: string;
    label: string;
  } | null>(null);

  // Custom secure video player state & references
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRateState] = useState(1.0);
  const [playbackQuality, setPlaybackQualityState] = useState("default");
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const speedMenuRef = useRef<HTMLDivElement>(null);
  const qualityMenuRef = useRef<HTMLDivElement>(null);
  const [isDevToolsOpen, setIsDevToolsOpen] = useState(false);

  // Security: Block inspect elements, shortcuts, and right-click
  useEffect(() => {
    if (!user || user.userType !== "student") {
      return;
    }

    // 1. Prevent right-click globally for students
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      showToast(
        lang === "ar" 
          ? "🔒 عذراً، نسخ أو فحص محتوى المنصة غير مسموح لحماية حقوق النشر" 
          : "🔒 Copying or inspecting platform content is strictly prohibited for copyright protection", 
        "error"
      );
    };

    // 2. Prevent Developer Tools hotkeys (F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C, Ctrl+U, Cmd+Opt+I)
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      
      const isInspectKey = 
        e.key === "F12" ||
        // Ctrl+Shift+I / Cmd+Opt+I
        (e.shiftKey && (e.ctrlKey || e.metaKey || (isMac && e.altKey)) && (e.key === "I" || e.key === "i")) ||
        // Ctrl+Shift+C / Cmd+Opt+C
        (e.shiftKey && (e.ctrlKey || e.metaKey || (isMac && e.altKey)) && (e.key === "C" || e.key === "c")) ||
        // Ctrl+Shift+J / Cmd+Opt+J
        (e.shiftKey && (e.ctrlKey || e.metaKey || (isMac && e.altKey)) && (e.key === "J" || e.key === "j")) ||
        // Ctrl+U / Cmd+Opt+U (View Source)
        ((e.ctrlKey || e.metaKey || (isMac && e.altKey)) && (e.key === "U" || e.key === "u"));

      if (isInspectKey) {
        e.preventDefault();
        showToast(
          lang === "ar" 
            ? "🔒 تم حظر أدوات المطور لحماية المحتوى" 
            : "🔒 Developer tools are blocked for content protection", 
          "error"
        );
        return false;
      }
    };

    // Listeners
    document.addEventListener("contextmenu", handleContextMenu);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [user, lang]);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (speedMenuRef.current && !speedMenuRef.current.contains(event.target as Node)) {
        setShowSpeedMenu(false);
      }
      if (qualityMenuRef.current && !qualityMenuRef.current.contains(event.target as Node)) {
        setShowQualityMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Sync isFullscreen with standard browser full screen events
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);
    document.addEventListener("mozfullscreenchange", handleFullscreenChange);
    document.addEventListener("MSFullscreenChange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      document.removeEventListener("mozfullscreenchange", handleFullscreenChange);
      document.removeEventListener("MSFullscreenChange", handleFullscreenChange);
    };
  }, []);

  // Reset player controls on active lesson change
  useEffect(() => {
    setIsPlaying(false);
    setIsMuted(false);
    setPlaybackRateState(1.0);
    setPlaybackQualityState("default");
    setShowSpeedMenu(false);
    setShowQualityMenu(false);
  }, [selectedLesson]);

  // Video playback messaging helpers
  const changePlaybackRate = (rate: number) => {
    if (!iframeRef.current) return;
    iframeRef.current.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func: "setPlaybackRate", args: [rate] }),
      "*"
    );
    setPlaybackRateState(rate);
    setShowSpeedMenu(false);
  };

  const changePlaybackQuality = (quality: string) => {
    if (!iframeRef.current) return;
    iframeRef.current.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func: "setPlaybackQuality", args: [quality] }),
      "*"
    );
    setPlaybackQualityState(quality);
    setShowQualityMenu(false);
  };

  // Video playback messaging helpers
  const togglePlay = () => {
    if (!iframeRef.current) return;
    const command = isPlaying ? "pauseVideo" : "playVideo";
    iframeRef.current.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func: command, args: [] }),
      "*"
    );
    setIsPlaying(!isPlaying);
  };

  const toggleMute = () => {
    if (!iframeRef.current) return;
    const command = isMuted ? "unMute" : "mute";
    iframeRef.current.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func: command, args: [] }),
      "*"
    );
    setIsMuted(!isMuted);
  };

  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch((err) => {
        console.error("Fullscreen request failed", err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch((err) => {
        console.error("Fullscreen exit failed", err);
      });
    }
  };

  // Document direction & fonts
  useEffect(() => {
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    localStorage.setItem("accou_lang", lang);
  }, [lang]);

  // Toast auto-clear
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Rate limit / lockout countdown
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (lockoutTimer > 0) {
      interval = setInterval(() => {
        setLockoutTimer((prev) => {
          if (prev <= 1) {
            localStorage.removeItem("accou_lockout_expires");
            localStorage.setItem("accou_failed_attempts", "0");
            setFailedAttempts(0);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [lockoutTimer]);

  // Load public configurations on start
  const fetchPublicSettings = async () => {
    try {
      const res = await fetch("/api/public/settings");
      const data = await res.json();
      setPublicSettings(data);
    } catch (e) {
      console.error("Failed to load platform settings", e);
    }
  };

  useEffect(() => {
    fetchPublicSettings();
  }, []);

  // Sync token authentication state
  useEffect(() => {
    if (token) {
      setLoading(true);
      fetch("/api/auth/session", {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => {
          if (res.ok) return res.json();
          throw new Error("Session expired");
        })
        .then((data) => {
          setUser({ userType: data.userType, id: data.id, name: data.name });
          fetchCoreData(token);
        })
        .catch(() => {
          handleLogout();
        })
        .finally(() => setLoading(false));
    }
  }, [token]);

  // Periodic background data sync (so admin edits are visible to all students and devices immediately)
  useEffect(() => {
    if (!token) return;
    
    const interval = setInterval(() => {
      fetchCoreData(token);
      fetchPublicSettings();
    }, 12000); // Sync every 12 seconds
    
    return () => clearInterval(interval);
  }, [token]);

  // Fetch core business data depending on token
  const fetchCoreData = async (activeToken: string) => {
    try {
      // Fetch Courses
      const coursesRes = await fetch("/api/courses", {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (coursesRes.ok) {
        const coursesData = await coursesRes.json();
        setCourses(coursesData);
      }

      // Fetch Lessons
      const lessonsRes = await fetch("/api/lessons", {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (lessonsRes.ok) {
        const lessonsData = await lessonsRes.json();
        setLessons(lessonsData);
      }

      // If user is Admin, fetch admin panels data
      const checkSessionRes = await fetch("/api/auth/session", {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      const checkSession = await checkSessionRes.json();

      if (checkSession.userType === "admin") {
        // Fetch Admin Settings
        const settingsRes = await fetch("/api/admin/settings", {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        if (settingsRes.ok) {
          const settingsData = await settingsRes.json();
          setFullSettings(settingsData);
        }

        // Fetch Students
        const studentsRes = await fetch("/api/admin/students", {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        if (studentsRes.ok) {
          const studentsData = await studentsRes.json();
          setStudents(studentsData);
        }
      }
    } catch (e) {
      showToast(t("error"), "error");
    }
  };

  // Translation helpers
  const t = (key: keyof typeof translations["en"]) => {
    return translations[lang][key] || translations["en"][key] || key;
  };

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("accou_token");
    setSelectedCourse(null);
    setSelectedLesson(null);
  };

  // Failed login tracking for rate limiting (Brute force protection)
  const handleFailedLoginAttempt = () => {
    const attempts = failedAttempts + 1;
    setFailedAttempts(attempts);
    localStorage.setItem("accou_failed_attempts", String(attempts));

    if (attempts >= 5) {
      const lockoutLength = 30; // 30 seconds lockdown
      const expiresAt = Date.now() + lockoutLength * 1000;
      localStorage.setItem("accou_lockout_expires", String(expiresAt));
      setLockoutTimer(lockoutLength);
      showToast(t("lockedOut").replace("{time}", String(lockoutLength)), "error");
    } else {
      showToast(t("errorLogin") + ` (${attempts}/5)`, "error");
    }
  };

  // Student login action
  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutTimer > 0) return;
    if (!studentCode || !studentPassword) return;

    setLoading(true);
    try {
      const response = await fetch("/api/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: studentCode, password: studentPassword }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        localStorage.setItem("accou_token", data.token);
        localStorage.setItem("accou_failed_attempts", "0");
        setFailedAttempts(0);
        setToken(data.token);
        setUser({ userType: "student", id: data.student.code, name: data.student.nameAr });
        showToast(t("success"), "success");
        setStudentCode("");
        setStudentPassword("");
      } else {
        handleFailedLoginAttempt();
      }
    } catch (error) {
      showToast(t("error"), "error");
    } finally {
      setLoading(false);
    }
  };

  // Admin login action
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutTimer > 0) return;
    if (!adminPassword) return;

    setLoading(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: adminPassword }),
      });

      const data = await response.json();
      if (response.ok && data.success) {
        localStorage.setItem("accou_token", data.token);
        localStorage.setItem("accou_failed_attempts", "0");
        setFailedAttempts(0);
        setToken(data.token);
        setUser({ userType: "admin", id: "admin", name: "Administrator" });
        showToast(t("success"), "success");
        setAdminPassword("");
      } else {
        handleFailedLoginAttempt();
      }
    } catch (error) {
      showToast(t("error"), "error");
    } finally {
      setLoading(false);
    }
  };

  // Mark lesson as complete toggle
  const toggleLessonCompleted = (lessonId: string) => {
    let updated = [...completedLessons];
    if (updated.includes(lessonId)) {
      updated = updated.filter((id) => id !== lessonId);
    } else {
      updated.push(lessonId);
    }
    setCompletedLessons(updated);
    localStorage.setItem("accou_completed_lessons", JSON.stringify(updated));
  };

  // Parse Youtube ID safely
  const getYouTubeId = (url: string) => {
    if (!url) return "";
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?\s*v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : url;
  };

  // Filtering students
  const filteredStudents = useMemo(() => {
    return students.filter(
      (s) =>
        s.code.toLowerCase().includes(searchStudentQuery.toLowerCase()) ||
        s.nameAr.toLowerCase().includes(searchStudentQuery.toLowerCase()) ||
        s.nameEn.toLowerCase().includes(searchStudentQuery.toLowerCase())
    );
  }, [students, searchStudentQuery]);

  // Admin Panel Action: Register/Update student
  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = activeStudentEditor || newStudent;

    if (!payload.code || !payload.password || !payload.nameAr || !payload.nameEn) {
      showToast("Please fill all student details", "error");
      return;
    }

    try {
      const res = await fetch("/api/admin/students", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        showToast(t("success"), "success");
        fetchCoreData(token!);
        setActiveStudentEditor(null);
        setNewStudent({ code: "", password: "", nameAr: "", nameEn: "", enrolledCourses: [] });
      } else {
        showToast(t("error"), "error");
      }
    } catch (err) {
      showToast(t("error"), "error");
    }
  };

  // Admin Panel Action: Delete Student
  const handleDeleteStudent = (code: string) => {
    const student = students.find((s) => s.code === code);
    setDeleteConfirmation({
      type: "student",
      id: code,
      label: student ? `${student.nameAr} (${student.code})` : code,
    });
  };

  // Admin Panel Action: Save Course (Add or edit)
  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = activeCourseEditor || newCourse;

    if (!payload.id || !payload.nameAr || !payload.nameEn) {
      showToast("Please enter course ID and names", "error");
      return;
    }

    try {
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        showToast(t("success"), "success");
        fetchCoreData(token!);
        setActiveCourseEditor(null);
        setNewCourse({ id: "", nameAr: "", nameEn: "", descriptionAr: "", descriptionEn: "", order: 1 });
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || t("error"), "error");
      }
    } catch (err) {
      showToast(t("error"), "error");
    }
  };

  // Admin Panel Action: Delete Course
  const handleDeleteCourse = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    setDeleteConfirmation({
      type: "course",
      id: courseId,
      label: course ? (lang === "ar" ? course.nameAr : course.nameEn) : courseId,
    });
  };

  // Admin Panel Action: Save Lesson
  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = activeLessonEditor || newLesson;

    if (!payload.id || !payload.courseId || !payload.titleAr || !payload.titleEn || !payload.videoUrl) {
      showToast("Please enter all lesson attributes", "error");
      return;
    }

    try {
      const res = await fetch("/api/admin/lessons", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        showToast(t("success"), "success");
        fetchCoreData(token!);
        setActiveLessonEditor(null);
        setNewLesson({ id: "", courseId: "", titleAr: "", titleEn: "", videoUrl: "", order: 1 });
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || t("error"), "error");
      }
    } catch (err) {
      showToast(t("error"), "error");
    }
  };

  // Admin Panel Action: Delete Lesson
  const handleDeleteLesson = (lessonId: string) => {
    const lesson = lessons.find((l) => l.id === lessonId);
    setDeleteConfirmation({
      type: "lesson",
      id: lessonId,
      label: lesson ? (lang === "ar" ? lesson.titleAr : lesson.titleEn) : lessonId,
    });
  };

  // Execute actual deletion after user confirms in the custom dialog
  const executeDelete = async () => {
    if (!deleteConfirmation) return;
    const { type, id } = deleteConfirmation;
    setDeleteConfirmation(null);

    try {
      let url = "";
      if (type === "student") url = `/api/admin/students/${id}`;
      else if (type === "course") url = `/api/admin/courses/${id}`;
      else if (type === "lesson") url = `/api/admin/lessons/${id}`;

      const res = await fetch(url, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        showToast(t("success"), "success");
        fetchCoreData(token!);
      } else {
        const errData = await res.json().catch(() => ({}));
        showToast(errData.error || t("error"), "error");
      }
    } catch (err) {
      showToast(t("error"), "error");
    }
  };

  // Admin Panel Action: Save System Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullSettings || !fullSettings.adminPassword) return;

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(fullSettings),
      });

      if (res.ok) {
        showToast(t("success"), "success");
        fetchPublicSettings();
        fetchCoreData(token!);
      }
    } catch (err) {
      showToast(t("error"), "error");
    }
  };

  // Compute platform details dynamically
  const platformTitle = useMemo(() => {
    if (lang === "ar") {
      return publicSettings?.platformNameAr || "أكو كور";
    }
    return publicSettings?.platformNameEn || "ACCOU-CORE";
  }, [publicSettings, lang]);

  const platformAnnouncement = useMemo(() => {
    if (lang === "ar") {
      return publicSettings?.announcementAr || "";
    }
    return publicSettings?.announcementEn || "";
  }, [publicSettings, lang]);

  return (
    <div className="min-h-screen bg-[#0b0f19] text-[#f1f5f9] flex flex-col font-sans selection:bg-amber-500 selection:text-slate-900 overflow-x-hidden">
      {/* Top Announcement Bar */}
      {platformAnnouncement && (
        <div className="bg-gradient-to-r from-amber-600 via-yellow-500 to-amber-600 text-slate-950 font-bold text-center py-2 px-4 text-sm tracking-wide shadow-md border-b border-amber-400 relative overflow-hidden flex items-center justify-center gap-2">
          <Award className="w-4 h-4 animate-bounce" />
          <span className="animate-fade-in">{platformAnnouncement}</span>
        </div>
      )}

      {/* Main Navigation Header */}
      <header className="sticky top-0 z-40 bg-[#0e1626]/95 backdrop-blur-md border-b border-slate-800/80 shadow-lg px-4 lg:px-8 py-4 transition-all">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-400 p-0.5 flex items-center justify-center shadow-md shadow-amber-500/20">
              <div className="w-full h-full bg-[#0e1626] rounded-[10px] flex items-center justify-center">
                <Layers className="w-5 h-5 text-amber-500" />
              </div>
            </div>
            <div>
              <h1 className="text-xl lg:text-2xl font-extrabold tracking-tight bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-200 bg-clip-text text-transparent">
                {platformTitle}
              </h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide block uppercase">
                {t("slogan")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 lg:gap-4">
            {/* Language Switch */}
            <button
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 hover:border-amber-500/50 transition text-xs font-semibold"
            >
              <Globe className="w-3.5 h-3.5 text-amber-500" />
              <span>{lang === "ar" ? "English" : "العربية"}</span>
            </button>

            {/* User details and Logout */}
            {user && (
              <div className="flex items-center gap-3">
                <div className="hidden md:flex flex-col text-right">
                  <span className="text-xs text-slate-400">{t("welcome")}</span>
                  <span className="text-xs font-bold text-amber-400">{user.name}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg bg-red-950/40 text-red-400 hover:bg-red-900/60 border border-red-900/40 hover:border-red-500 transition"
                  title={t("logout")}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Container Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 lg:p-8">
        {/* Toast Notification */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.95 }}
              className={`fixed top-24 left-1/2 -translate-x-1/2 z-50 px-6 py-3.5 rounded-xl border shadow-xl flex items-center gap-3 text-sm font-semibold backdrop-blur ${
                toast.type === "success"
                  ? "bg-emerald-950/90 text-emerald-300 border-emerald-500/40"
                  : "bg-red-950/90 text-red-300 border-red-500/40"
              }`}
            >
              {toast.type === "success" ? <CheckCircle className="w-5 h-5 text-emerald-400" /> : <AlertCircle className="w-5 h-5 text-red-400" />}
              <span>{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Global Loading Overlay */}
        {loading && (
          <div className="fixed inset-0 z-50 bg-[#0b0f19]/80 backdrop-blur-sm flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-sm font-bold text-slate-300 tracking-wide">{t("loggingIn")}</p>
            </div>
          </div>
        )}

        {/* Brute Force Cooldown Lockout Guard */}
        <AnimatePresence>
          {lockoutTimer > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-[#0b0f19] flex flex-col items-center justify-center p-6 text-center"
            >
              <div className="max-w-md bg-slate-900 border-2 border-red-500/30 p-8 rounded-3xl shadow-2xl relative overflow-hidden flex flex-col items-center">
                <div className="absolute inset-0 bg-red-500/5 animate-pulse"></div>
                <div className="w-20 h-20 bg-red-950/50 border border-red-500 rounded-full flex items-center justify-center mb-6 relative">
                  <div className="absolute inset-0 bg-red-500/20 rounded-full animate-ping"></div>
                  <LockKeyhole className="w-10 h-10 text-red-400" />
                </div>
                <h3 className="text-2xl font-black text-red-400 tracking-wide mb-3">
                  {lang === "ar" ? "قفل الحماية الأمنية" : "Security Lock Active"}
                </h3>
                <p className="text-sm text-slate-400 mb-6 leading-relaxed">
                  {t("lockedOut").replace("{time}", String(lockoutTimer))}
                </p>
                <div className="text-5xl font-black text-amber-500 tracking-wider mb-6 bg-[#0b0f19] py-3 px-6 rounded-xl border border-slate-800">
                  {lockoutTimer}s
                </div>
                <p className="text-xs text-slate-500">
                  {lang === "ar"
                    ? "درع مكافحة الاختراق مفعل لمنع التخمين العشوائي."
                    : "Anti-Brute Force shields activated to protect account integrity."}
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* VIEW 1: GATE / SIGN-IN SCREEN */}
        {!user && lockoutTimer === 0 && (
          <div className="max-w-md mx-auto my-8 lg:my-16">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#0e1626] border border-slate-800/80 rounded-3xl shadow-2xl overflow-hidden shadow-black/40"
            >
              {/* Security Shield Header */}
              <div className="bg-gradient-to-r from-slate-900 to-slate-850 p-6 border-b border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Shield className="w-5 h-5 text-amber-500" />
                  <span className="text-sm font-bold tracking-wide text-slate-300">
                    {t("securityStatus")}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/80 text-emerald-400 border border-emerald-800/40 text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>{t("vulnerabilityShield")}</span>
                </div>
              </div>

              {/* Login Mode Selector */}
              <div className="grid grid-cols-2 bg-slate-900 border-b border-slate-800">
                <button
                  onClick={() => {
                    setLoginMode("student");
                    setStudentCode("");
                    setStudentPassword("");
                  }}
                  className={`py-4 text-sm font-bold transition-all relative ${
                    loginMode === "student" ? "text-amber-400 bg-[#0e1626]" : "text-slate-400 hover:text-slate-300"
                  }`}
                >
                  {t("studentLogin")}
                  {loginMode === "student" && (
                    <motion.div layoutId="modeUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500" />
                  )}
                </button>
                <button
                  onClick={() => {
                    setLoginMode("admin");
                    setAdminPassword("");
                  }}
                  className={`py-4 text-sm font-bold transition-all relative ${
                    loginMode === "admin" ? "text-amber-400 bg-[#0e1626]" : "text-slate-400 hover:text-slate-300"
                  }`}
                >
                  {t("adminLogin")}
                  {loginMode === "admin" && (
                    <motion.div layoutId="modeUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500" />
                  )}
                </button>
              </div>

              {/* Form Content */}
              <div className="p-8">
                {loginMode === "student" ? (
                  <form onSubmit={handleStudentLogin} className="space-y-6">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wide text-slate-400 mb-2">
                        {t("studentCode")}
                      </label>
                      <input
                        type="text"
                        value={studentCode}
                        onChange={(e) => setStudentCode(e.target.value)}
                        placeholder={t("enterCode")}
                        required
                        className="w-full bg-slate-900/60 border border-slate-800 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 rounded-xl px-4 py-3.5 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wide text-slate-400 mb-2">
                        {t("password")}
                      </label>
                      <input
                        type="password"
                        value={studentPassword}
                        onChange={(e) => setStudentPassword(e.target.value)}
                        placeholder={t("enterPassword")}
                        autoComplete="current-password"
                        required
                        className="w-full bg-slate-900/60 border border-slate-800 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 rounded-xl px-4 py-3.5 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-extrabold py-3.5 px-6 rounded-xl transition shadow-lg shadow-amber-500/15 flex items-center justify-center gap-2 text-sm uppercase tracking-wider"
                    >
                      <Lock className="w-4 h-4" />
                      <span>{t("login")}</span>
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleAdminLogin} className="space-y-6">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wide text-slate-400 mb-2">
                        {t("password")}
                      </label>
                      <input
                        type="password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder={t("enterPassword")}
                        autoComplete="current-password"
                        required
                        className="w-full bg-slate-900/60 border border-slate-800 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 rounded-xl px-4 py-3.5 text-sm text-slate-100 placeholder:text-slate-500 outline-none transition"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-extrabold py-3.5 px-6 rounded-xl transition shadow-lg shadow-amber-500/15 flex items-center justify-center gap-2 text-sm uppercase tracking-wider"
                    >
                      <Lock className="w-4 h-4" />
                      <span>{t("login")}</span>
                    </button>
                  </form>
                )}

                {/* Additional Shield Details */}
                <div className="mt-8 pt-6 border-t border-slate-800/80 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-amber-500" />
                  <span>{t("bruteForceProtection")}</span>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* VIEW 2: STUDENT PORTAL */}
        {user && user.userType === "student" && (
          <div className="space-y-8">
            {/* Header Greeting & Statistics */}
            <div className="bg-gradient-to-br from-[#0e1626] to-[#121c32] rounded-3xl p-6 lg:p-8 border border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-6 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl"></div>
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-amber-400">
                  {t("studentDashboard")}
                </span>
                <h2 className="text-2xl lg:text-3xl font-black tracking-tight mt-1">
                  {t("welcome")}, {user.name}!
                </h2>
                <p className="text-sm text-slate-400 mt-2 max-w-xl">
                  {t("studentPortalDesc")}
                </p>
              </div>

              {/* Progress Panel */}
              <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 md:w-80 flex flex-col justify-center">
                <div className="flex justify-between items-center text-xs font-bold text-slate-400 mb-2">
                  <span>{t("progress")}</span>
                  <span className="text-amber-400">
                    {lessons.length > 0
                      ? Math.round((completedLessons.filter(id => lessons.some(l => l.id === id)).length / lessons.length) * 100)
                      : 0}
                    %
                  </span>
                </div>
                <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-500"
                    style={{
                      width: `${
                        lessons.length > 0
                          ? (completedLessons.filter(id => lessons.some(l => l.id === id)).length / lessons.length) * 100
                          : 0
                      }%`,
                    }}
                  ></div>
                </div>
                <div className="flex justify-between items-center text-[10px] text-slate-500 mt-2 font-semibold">
                  <span>
                    {completedLessons.filter(id => lessons.some(l => l.id === id)).length} / {lessons.length} {t("lessons")}
                  </span>
                </div>
              </div>
            </div>

            {/* Main Interactive Student View Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column: Course Selector Grid */}
              <div className="lg:col-span-1 space-y-4">
                <h3 className="text-lg font-bold tracking-tight text-slate-300 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-amber-500" />
                  <span>{t("allCourses")}</span>
                </h3>

                <div className="space-y-3.5">
                  {courses.length === 0 ? (
                    <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl text-center text-slate-500 text-sm">
                      {lang === "ar" ? "لا توجد دورات مسجلة لك حالياً." : "No courses are currently assigned to you."}
                    </div>
                  ) : (
                    courses.map((course) => {
                      const courseLessons = lessons.filter((l) => l.courseId === course.id);
                      const completedCount = courseLessons.filter((l) => completedLessons.includes(l.id)).length;
                      const isSelected = selectedCourse?.id === course.id;

                      return (
                        <button
                          key={course.id}
                          onClick={() => {
                            setSelectedCourse(course);
                            // Auto select first lesson if available
                            const firstLesson = courseLessons.find((l) => l.order === 1) || courseLessons[0];
                            setSelectedLesson(firstLesson || null);
                          }}
                          className={`w-full text-right md:text-start p-4 rounded-2xl border transition-all flex flex-col gap-2 ${
                            isSelected
                              ? "bg-[#121c32]/80 border-amber-500/60 shadow-lg shadow-amber-500/5 text-[#f1f5f9]"
                              : "bg-[#0e1626]/85 border-slate-800/80 hover:bg-slate-800/40 text-slate-300 hover:border-slate-700"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 w-full">
                            <span className="text-xs font-bold text-amber-400 uppercase">
                              {lang === "ar" ? `مقرر ${course.order || ""}` : `Course ${course.order || ""}`}
                            </span>
                            {completedCount === courseLessons.length && courseLessons.length > 0 && (
                              <CheckCircle className="w-4 h-4 text-emerald-400" />
                            )}
                          </div>
                          <h4 className="font-bold text-sm tracking-tight line-clamp-1">
                            {lang === "ar" ? course.nameAr : course.nameEn}
                          </h4>
                          <p className="text-xs text-slate-400 line-clamp-2">
                            {lang === "ar" ? course.descriptionAr : course.descriptionEn}
                          </p>

                          {courseLessons.length > 0 && (
                            <div className="mt-2 w-full">
                              <div className="flex justify-between items-center text-[10px] text-slate-500 mb-1">
                                <span>{lang === "ar" ? "مستوى الإنجاز" : "Progress"}</span>
                                <span>
                                  {completedCount}/{courseLessons.length}
                                </span>
                              </div>
                              <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-amber-500 to-amber-400"
                                  style={{ width: `${(completedCount / courseLessons.length) * 100}%` }}
                                ></div>
                              </div>
                            </div>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Right Columns: Active Course Video Hub */}
              <div className="lg:col-span-2 space-y-6">
                {selectedCourse ? (
                  <div className="space-y-6">
                    {/* Active Course Title Card */}
                    <div className="bg-[#0e1626] border border-slate-800/80 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-xl font-extrabold text-amber-400 tracking-tight">
                          {lang === "ar" ? selectedCourse.nameAr : selectedCourse.nameEn}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1">
                          {lang === "ar" ? selectedCourse.descriptionAr : selectedCourse.descriptionEn}
                        </p>
                      </div>
                    </div>

                    {/* YouTube Custom Video Player Section */}
                    {selectedLesson ? (
                      <div className="space-y-4">
                        <div 
                          ref={playerContainerRef}
                          className="relative aspect-video w-full rounded-2xl overflow-hidden border border-slate-800 bg-black shadow-2xl group select-none"
                          onContextMenu={(e) => {
                            e.preventDefault();
                            showToast(lang === "ar" ? "🔒 عذراً، نسخ رابط الفيديو أو مشاركته غير مسموح لحماية المحتوى" : "🔒 Sharing or copying video URLs is strictly prohibited for content protection", "error");
                          }}
                        >
                          <iframe
                            ref={iframeRef}
                            width="100%"
                            height="100%"
                            src={`https://www.youtube.com/embed/${getYouTubeId(selectedLesson.videoUrl)}?autoplay=0&rel=0&modestbranding=1&controls=1&disablekb=1&fs=0&iv_load_policy=3&enablejsapi=1`}
                            title="ACCOU-CORE Player"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            className="w-full h-full select-none"
                          ></iframe>

                          {/* PROTECTION SHIELD LAYERS */}

                          {/* B. Top bar cover - shields Video Title, Channel logo, and "Share" button */}
                          <div 
                            className="absolute top-0 left-0 right-0 h-16 bg-transparent z-10 pointer-events-auto cursor-default select-none" 
                            title={lang === "ar" ? "محمي بموجب حقوق الملكية الفكرية" : "Protected under intellectual property laws"}
                            onClick={(e) => e.stopPropagation()}
                          />

                          {/* C. Full Bottom bar cover - shields YouTube Logo, "Watch on YouTube", timelines, and native controls */}
                          <div 
                            className="absolute bottom-0 left-0 right-0 h-16 bg-transparent z-10 pointer-events-auto cursor-default select-none" 
                            title={lang === "ar" ? "محمي بموجب حقوق الملكية الفكرية" : "Protected under intellectual property laws"}
                            onClick={(e) => {
                              e.stopPropagation();
                              e.preventDefault();
                            }}
                          />

                          {/* D. Custom Player Control Bar - overlayed on top of the bottom block layer */}
                          <div className="absolute bottom-0 left-0 right-0 h-16 bg-slate-950/95 border-t border-slate-800/60 z-20 flex items-center justify-between px-6 select-none pointer-events-auto">
                            {/* Left: Play/Pause & Mute Toggles */}
                            <div className="flex items-center gap-4">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  togglePlay();
                                }}
                                className="p-2 rounded-lg hover:bg-slate-800/80 text-amber-400 transition-all active:scale-95 cursor-pointer flex items-center justify-center border border-slate-800/40"
                                title={isPlaying ? (lang === "ar" ? "إيقاف مؤقت" : "Pause") : (lang === "ar" ? "تشغيل" : "Play")}
                              >
                                {isPlaying ? <Pause className="w-5 h-5 fill-amber-400" /> : <Play className="w-5 h-5 fill-amber-400" />}
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleMute();
                                }}
                                className="p-2 rounded-lg hover:bg-slate-800/80 text-slate-300 hover:text-white transition-all active:scale-95 cursor-pointer flex items-center justify-center border border-slate-800/40"
                                title={isMuted ? (lang === "ar" ? "إلغاء الكتم" : "Unmute") : (lang === "ar" ? "كتم الصوت" : "Mute")}
                              >
                                {isMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
                              </button>
                            </div>

                            {/* Center: Protection Logo Badge */}
                            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-800/50">
                              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
                              <span className="text-[10px] font-bold text-slate-400 tracking-wider font-mono">
                                {lang === "ar" ? "بث مشفر وآمن ومحمي" : "SECURE ENCRYPTED PLAYBACK"}
                              </span>
                            </div>

                            {/* Right: Custom Video Speed & Quality Controls */}
                            <div className="flex items-center gap-3">
                              {/* Custom Playback Speed Controller */}
                              <div className="relative" ref={speedMenuRef}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setShowSpeedMenu(!showSpeedMenu);
                                    setShowQualityMenu(false);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 text-amber-400 hover:text-white transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 border border-slate-800/40 text-[10px] md:text-xs font-mono font-bold bg-slate-900/60"
                                  title={lang === "ar" ? "سرعة التشغيل" : "Playback Speed"}
                                >
                                  <Gauge className="w-3.5 h-3.5 text-amber-500" />
                                  <span>{playbackRate}x</span>
                                </button>
                                
                                {showSpeedMenu && (
                                  <div className="absolute bottom-12 right-0 bg-slate-950 border border-slate-800 rounded-xl py-1.5 w-24 shadow-2xl z-30 flex flex-col">
                                    {[0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0].map((rate) => (
                                      <button
                                        key={rate}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          changePlaybackRate(rate);
                                        }}
                                        className={`px-3 py-1.5 text-left text-xs font-mono transition-colors hover:bg-amber-500/10 hover:text-amber-400 ${
                                          playbackRate === rate ? "text-amber-400 bg-amber-500/5 font-bold" : "text-slate-300"
                                        }`}
                                      >
                                        {rate === 1.0 ? (lang === "ar" ? "عادي" : "Normal") : `${rate}x`}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Custom Playback Quality Controller */}
                              <div className="relative" ref={qualityMenuRef}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setShowQualityMenu(!showQualityMenu);
                                    setShowSpeedMenu(false);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg hover:bg-slate-800/80 text-amber-400 hover:text-white transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 border border-slate-800/40 text-[10px] md:text-xs font-bold bg-slate-900/60"
                                  title={lang === "ar" ? "جودة الفيديو" : "Video Quality"}
                                >
                                  <Sliders className="w-3.5 h-3.5 text-amber-500" />
                                  <span>
                                    {playbackQuality === "default" 
                                      ? (lang === "ar" ? "تلقائي" : "Auto") 
                                      : playbackQuality === "hd1080" 
                                      ? "1080p" 
                                      : playbackQuality === "hd720" 
                                      ? "720p" 
                                      : playbackQuality === "large" 
                                      ? "480p" 
                                      : playbackQuality === "medium" 
                                      ? "360p" 
                                      : "240p"}
                                  </span>
                                </button>
                                
                                {showQualityMenu && (
                                  <div className="absolute bottom-12 right-0 bg-slate-950 border border-slate-800 rounded-xl py-1.5 w-32 shadow-2xl z-30 flex flex-col">
                                    {[
                                      { value: "hd1080", label: "1080p HD" },
                                      { value: "hd720", label: "720p HD" },
                                      { value: "large", label: "480p" },
                                      { value: "medium", label: "360p" },
                                      { value: "small", label: "240p" },
                                      { value: "default", label: lang === "ar" ? "تلقائي (Auto)" : "Auto" }
                                    ].map((q) => (
                                      <button
                                        key={q.value}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          changePlaybackQuality(q.value);
                                        }}
                                        className={`px-3 py-1.5 text-left text-xs transition-colors hover:bg-amber-500/10 hover:text-amber-400 ${
                                          playbackQuality === q.value ? "text-amber-400 bg-amber-500/5 font-bold" : "text-slate-300"
                                        }`}
                                      >
                                        {q.label}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleFullscreen();
                                }}
                                className="p-2 rounded-lg hover:bg-slate-800/80 text-slate-300 hover:text-white transition-all active:scale-95 cursor-pointer flex items-center justify-center border border-slate-800/40 bg-slate-900/60"
                                title={isFullscreen ? (lang === "ar" ? "خروج من ملء الشاشة" : "Exit Fullscreen") : (lang === "ar" ? "ملء الشاشة" : "Fullscreen")}
                              >
                                {isFullscreen ? <Minimize2 className="w-5 h-5 text-amber-400" /> : <Maximize2 className="w-5 h-5 text-amber-400" />}
                              </button>
                            </div>
                          </div>

                          {/* DYNAMIC SECURITY WATERMARK OVERLAY */}
                          {user && (
                            <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-around items-center select-none opacity-15">
                              <div className="transform -rotate-12 text-slate-300 font-mono text-[9px] md:text-xs tracking-widest bg-black/30 px-2 py-0.5 rounded select-none">
                                {user.name} ({user.id}) - {lang === "ar" ? "منصة أكو كور التعليمية" : "ACCOU-CORE Educational Platform"}
                              </div>
                              <div className="transform rotate-12 text-slate-300 font-mono text-[9px] md:text-xs tracking-widest bg-black/30 px-2 py-0.5 rounded self-start ml-8 select-none">
                                {user.id} - {lang === "ar" ? "بث مشفر وآمن" : "SECURE ENCRYPTED STREAM"}
                              </div>
                              <div className="transform -rotate-6 text-slate-300 font-mono text-[9px] md:text-xs tracking-widest bg-black/30 px-2 py-0.5 rounded self-end mr-8 select-none">
                                {user.name} - {lang === "ar" ? "عرض حصري مرخص للطالب" : "Licensed Exclusive Student Playback"}
                              </div>
                            </div>
                          )}

                          {/* Small protective floating badge */}
                          <div className="absolute top-3 left-3 bg-red-600/85 text-white px-2 py-1 rounded text-[9px] md:text-xs font-bold tracking-wider uppercase z-20 shadow select-none flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                            <span>{lang === "ar" ? "محمي بـ ACCOU-SHIELD" : "PROTECTED BY ACCOU-SHIELD"}</span>
                          </div>
                        </div>

                        {/* Video Meta Bar */}
                        <div className="bg-[#0e1626] border border-slate-800 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div>
                            <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider mb-2 inline-block">
                              {lang === "ar" ? `الدرس ${selectedLesson.order}` : `Lesson ${selectedLesson.order}`}
                            </span>
                            <h4 className="text-lg font-bold text-slate-100 tracking-tight">
                              {lang === "ar" ? selectedLesson.titleAr : selectedLesson.titleEn}
                            </h4>
                          </div>

                          {/* Completion Toggle */}
                          <button
                            onClick={() => toggleLessonCompleted(selectedLesson.id)}
                            className={`px-5 py-3 rounded-xl border font-bold text-xs flex items-center justify-center gap-2.5 transition ${
                              completedLessons.includes(selectedLesson.id)
                                ? "bg-emerald-950/40 text-emerald-400 border-emerald-500/40 hover:bg-emerald-900/40"
                                : "bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 hover:border-amber-500"
                            }`}
                          >
                            <CheckCircle className={`w-4 h-4 ${completedLessons.includes(selectedLesson.id) ? "text-emerald-400" : "text-slate-400"}`} />
                            <span>{completedLessons.includes(selectedLesson.id) ? t("completed") : t("notCompleted")}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-[#0e1626] border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
                        <Video className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                        <p className="text-sm font-semibold">{t("noLessons")}</p>
                      </div>
                    )}

                    {/* Lessons list for active course */}
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold tracking-wider text-slate-400 uppercase">
                        {t("lessons")}
                      </h4>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {lessons
                          .filter((l) => l.courseId === selectedCourse.id)
                          .map((lesson) => {
                            const isActive = selectedLesson?.id === lesson.id;
                            const isCompleted = completedLessons.includes(lesson.id);

                            return (
                              <button
                                key={lesson.id}
                                onClick={() => setSelectedLesson(lesson)}
                                className={`p-3.5 rounded-xl border text-right md:text-start transition flex items-center gap-3.5 ${
                                  isActive
                                    ? "bg-[#121c32] border-amber-500/50 text-amber-400"
                                    : "bg-slate-900/60 border-slate-800 hover:bg-slate-800/40 text-slate-300"
                                }`}
                              >
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isActive ? "bg-amber-500/15 text-amber-400" : "bg-slate-800 text-slate-500"}`}>
                                  <Play className="w-3.5 h-3.5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[10px] text-slate-500 font-bold">
                                      {lang === "ar" ? `درس ${lesson.order}` : `Lesson ${lesson.order}`}
                                    </span>
                                    {isCompleted && <CheckCircle className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />}
                                  </div>
                                  <p className="text-xs font-bold truncate">
                                    {lang === "ar" ? lesson.titleAr : lesson.titleEn}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full bg-gradient-to-tr from-[#0e1626] to-[#121c32] border border-slate-800 p-12 rounded-3xl text-center flex flex-col items-center justify-center min-h-[400px]">
                    <div className="w-16 h-16 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mb-4 border border-amber-500/20 animate-pulse">
                      <BookOpen className="w-8 h-8" />
                    </div>
                    <h3 className="text-xl font-bold tracking-tight text-slate-200">
                      {lang === "ar" ? "ابدأ رحلتك التعليمية الآن" : "Begin Your Learning Journey Now"}
                    </h3>
                    <p className="text-sm text-slate-400 mt-2 max-w-sm">
                      {lang === "ar"
                        ? "يرجى تحديد دورة محاسبية من القائمة الجانبية لبدء استعراض الدروس ومشاهدة الشروحات بالفيديو."
                        : "Please select an accounting course from the sidebar to start browsing and watching professional lessons."}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: ADMIN CONTROL CENTER */}
        {user && user.userType === "admin" && (
          <div className="space-y-8">
            {/* Admin Header Stats Panel */}
            <div className="bg-gradient-to-tr from-[#0e1626] to-slate-900 p-6 lg:p-8 rounded-3xl border border-slate-800 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
              <div>
                <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">{t("adminDashboard")}</span>
                <h2 className="text-2xl lg:text-3xl font-black tracking-tight mt-1">{t("platformName")} - {lang === "ar" ? "لوحة التحكم" : "Control Board"}</h2>
                <p className="text-xs text-slate-400 mt-1">{lang === "ar" ? "مرحبًا بك في لوحة تحرير الدورات والمقررات والطلاب بالكامل." : "Welcome to the full administrative manager for editing courses, lessons, and student privileges."}</p>
              </div>

              {/* Security Logs Badge */}
              <div className="flex items-center gap-3 px-4 py-2 bg-slate-950/80 border border-slate-800 rounded-2xl">
                <ShieldCheck className="w-5 h-5 text-amber-500 animate-pulse" />
                <div className="text-left">
                  <p className="text-[10px] text-slate-500 font-bold uppercase">{lang === "ar" ? "جدار الحماية الخلفي" : "BACKEND FIREWALL"}</p>
                  <p className="text-xs font-extrabold text-emerald-400">{t("secureBackend")}</p>
                </div>
              </div>
            </div>

            {/* Quick Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 bg-amber-500/10 text-amber-500 rounded-xl flex items-center justify-center border border-amber-500/20"><Layers className="w-5 h-5" /></div>
                <div><p className="text-[10px] text-slate-400 font-bold uppercase">{t("totalCourses")}</p><p className="text-lg font-black">{courses.length}</p></div>
              </div>
              <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 bg-blue-500/10 text-blue-400 rounded-xl flex items-center justify-center border border-blue-500/20"><Play className="w-5 h-5" /></div>
                <div><p className="text-[10px] text-slate-400 font-bold uppercase">{t("totalLessons")}</p><p className="text-lg font-black">{lessons.length}</p></div>
              </div>
              <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center border border-emerald-500/20"><Users className="w-5 h-5" /></div>
                <div><p className="text-[10px] text-slate-400 font-bold uppercase">{t("totalStudents")}</p><p className="text-lg font-black">{students.length}</p></div>
              </div>
              <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-3.5">
                <div className="w-10 h-10 bg-indigo-500/10 text-indigo-400 rounded-xl flex items-center justify-center border border-indigo-500/20"><ShieldCheck className="w-5 h-5" /></div>
                <div><p className="text-[10px] text-slate-400 font-bold uppercase">{lang === "ar" ? "أمان الاتصال" : "TLS/FIREWALL"}</p><p className="text-xs font-black text-emerald-400">100% SECURE</p></div>
              </div>
            </div>

            {/* Tab Navigation */}
            <div className="flex border-b border-slate-800 gap-1 overflow-x-auto pb-px">
              <button
                onClick={() => setAdminTab("courses")}
                className={`px-5 py-3 text-sm font-bold border-b-2 transition flex items-center gap-2 ${
                  adminTab === "courses" ? "border-amber-500 text-amber-400 bg-slate-900/30" : "border-transparent text-slate-400 hover:text-slate-300"
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>{t("courses")}</span>
              </button>
              <button
                onClick={() => setAdminTab("lessons")}
                className={`px-5 py-3 text-sm font-bold border-b-2 transition flex items-center gap-2 ${
                  adminTab === "lessons" ? "border-amber-500 text-amber-400 bg-slate-900/30" : "border-transparent text-slate-400 hover:text-slate-300"
                }`}
              >
                <Video className="w-4 h-4" />
                <span>{t("lessons")}</span>
              </button>
              <button
                onClick={() => setAdminTab("students")}
                className={`px-5 py-3 text-sm font-bold border-b-2 transition flex items-center gap-2 ${
                  adminTab === "students" ? "border-amber-500 text-amber-400 bg-slate-900/30" : "border-transparent text-slate-400 hover:text-slate-300"
                }`}
              >
                <Users className="w-4 h-4" />
                <span>{t("students")}</span>
              </button>
              <button
                onClick={() => setAdminTab("settings")}
                className={`px-5 py-3 text-sm font-bold border-b-2 transition flex items-center gap-2 ${
                  adminTab === "settings" ? "border-amber-500 text-amber-400 bg-slate-900/30" : "border-transparent text-slate-400 hover:text-slate-300"
                }`}
              >
                <SettingsIcon className="w-4 h-4" />
                <span>{t("settings")}</span>
              </button>
            </div>

            {/* TAB CONTENTS */}
            <div className="bg-[#0e1626] border border-slate-800 rounded-3xl p-6 shadow-xl">
              {/* TAB 1: COURSES MANAGEMENT */}
              {adminTab === "courses" && (
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-4">
                    <h3 className="font-extrabold text-lg text-amber-400">{lang === "ar" ? "قائمة المقررات الدراسية الثمانية" : "Course Portfolio (8 Core Courses)"}</h3>
                    <button
                      onClick={() => setActiveCourseEditor({ id: `course-${courses.length + 1}`, nameAr: "", nameEn: "", descriptionAr: "", descriptionEn: "", order: courses.length + 1 })}
                      className="px-4 py-2 bg-amber-500 text-slate-950 rounded-xl font-bold text-xs flex items-center gap-2 hover:bg-amber-600 transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t("addCourse")}</span>
                    </button>
                  </div>

                  {/* Course Cards Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {courses.map((course) => (
                      <div key={course.id} className="bg-slate-900 border border-slate-800/80 p-5 rounded-2xl flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-[10px] text-amber-500 font-bold bg-amber-500/5 border border-amber-500/10 px-2.5 py-0.5 rounded-full">
                              ID: {course.id}
                            </span>
                            <span className="text-[10px] text-slate-400 font-bold">
                              {lang === "ar" ? `ترتيب: ${course.order}` : `Order: ${course.order}`}
                            </span>
                          </div>
                          <h4 className="font-bold text-sm tracking-tight text-slate-100">{lang === "ar" ? course.nameAr : course.nameEn}</h4>
                          <h5 className="text-[11px] text-slate-500 mt-0.5">{lang === "ar" ? course.nameEn : course.nameAr}</h5>
                          <p className="text-xs text-slate-400 mt-2 line-clamp-2">{lang === "ar" ? course.descriptionAr : course.descriptionEn}</p>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/60">
                          <button
                            onClick={() => setActiveCourseEditor(course)}
                            className="p-2 bg-slate-800 hover:bg-slate-700 text-amber-400 rounded-lg transition"
                            title={t("edit")}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteCourse(course.id)}
                            className="p-2 bg-red-950/30 hover:bg-red-900/40 text-red-400 rounded-lg transition"
                            title={t("delete")}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Course Modal Editor overlay */}
                  {activeCourseEditor && (
                    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                      <div className="bg-[#0e1626] border border-slate-800 rounded-3xl w-full max-w-lg p-6 lg:p-8 shadow-2xl relative">
                        <h4 className="font-extrabold text-lg text-amber-400 mb-6">{t("changeCourseName")}</h4>
                        <form onSubmit={handleSaveCourse} className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-semibold text-slate-400 mb-1">Course ID</label>
                              <input
                                type="text"
                                value={activeCourseEditor.id}
                                disabled
                                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-500 outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-400 mb-1">Order Index</label>
                              <input
                                type="number"
                                value={activeCourseEditor.order}
                                onChange={(e) => setActiveCourseEditor({ ...activeCourseEditor, order: Number(e.target.value) })}
                                className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">{t("courseArName")}</label>
                            <input
                              type="text"
                              value={activeCourseEditor.nameAr}
                              onChange={(e) => setActiveCourseEditor({ ...activeCourseEditor, nameAr: e.target.value })}
                              required
                              className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">{t("courseEnName")}</label>
                            <input
                              type="text"
                              value={activeCourseEditor.nameEn}
                              onChange={(e) => setActiveCourseEditor({ ...activeCourseEditor, nameEn: e.target.value })}
                              required
                              className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">{lang === "ar" ? "الوصف (العربية)" : "Description (Arabic)"}</label>
                            <textarea
                              value={activeCourseEditor.descriptionAr || ""}
                              onChange={(e) => setActiveCourseEditor({ ...activeCourseEditor, descriptionAr: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2 text-xs text-slate-200 outline-none h-20 resize-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">{lang === "ar" ? "الوصف (الإنجليزية)" : "Description (English)"}</label>
                            <textarea
                              value={activeCourseEditor.descriptionEn || ""}
                              onChange={(e) => setActiveCourseEditor({ ...activeCourseEditor, descriptionEn: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2 text-xs text-slate-200 outline-none h-20 resize-none"
                            />
                          </div>

                          <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                            <button
                              type="button"
                              onClick={() => setActiveCourseEditor(null)}
                              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition"
                            >
                              {t("cancel")}
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl transition"
                            >
                              {t("save")}
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: LESSONS MANAGEMENT */}
              {adminTab === "lessons" && (
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-4">
                    <h3 className="font-extrabold text-lg text-amber-400">{lang === "ar" ? "إدارة دروس المقررات (8 دروس لكل مقرر)" : "Lessons Manager (8 lessons per course)"}</h3>
                    <button
                      onClick={() => setActiveLessonEditor({ id: `lesson-${Date.now()}`, courseId: courses[0]?.id || "", titleAr: "", titleEn: "", videoUrl: "", order: 1 })}
                      className="px-4 py-2 bg-amber-500 text-slate-950 rounded-xl font-bold text-xs flex items-center gap-2 hover:bg-amber-600 transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t("addLesson")}</span>
                    </button>
                  </div>

                  {/* Filter Lessons by Course */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {courses.map((course) => {
                      const courseLessons = lessons.filter((l) => l.courseId === course.id);

                      return (
                        <div key={course.id} className="bg-slate-900 border border-slate-800/80 p-4 rounded-2xl space-y-4">
                          <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                            <h4 className="font-extrabold text-sm text-amber-400">{lang === "ar" ? course.nameAr : course.nameEn}</h4>
                            <span className="text-xs bg-slate-800 text-slate-400 px-2 py-0.5 rounded font-bold">{courseLessons.length} {t("lessons")}</span>
                          </div>

                          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                            {courseLessons.map((lesson) => (
                              <div key={lesson.id} className="bg-slate-950 p-3 rounded-xl border border-slate-800/60 flex items-center justify-between gap-3 text-xs">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[10px] text-amber-500 font-extrabold">[{lesson.order}]</span>
                                    <p className="font-bold text-slate-200 truncate">{lang === "ar" ? lesson.titleAr : lesson.titleEn}</p>
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-1 text-slate-500 text-[10px]">
                                    <Video className="w-3 h-3 text-amber-500 flex-shrink-0" />
                                    <span className="truncate">{lesson.videoUrl}</span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={() => setActiveLessonEditor(lesson)}
                                    className="p-1.5 bg-slate-800 hover:bg-slate-750 text-amber-400 rounded-md transition"
                                    title={t("edit")}
                                  >
                                    <Edit2 className="w-3 h-3" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteLesson(lesson.id)}
                                    className="p-1.5 bg-red-950/20 hover:bg-red-900/30 text-red-400 rounded-md transition"
                                    title={t("delete")}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Lesson Editor Overlay */}
                  {activeLessonEditor && (
                    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                      <div className="bg-[#0e1626] border border-slate-800 rounded-3xl w-full max-w-lg p-6 lg:p-8 shadow-2xl relative">
                        <h4 className="font-extrabold text-lg text-amber-400 mb-6">{lang === "ar" ? "تحرير بيانات الدرس" : "Edit Lesson Information"}</h4>
                        <form onSubmit={handleSaveLesson} className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-semibold text-slate-400 mb-1">Parent Course</label>
                              <select
                                value={activeLessonEditor.courseId}
                                onChange={(e) => setActiveLessonEditor({ ...activeLessonEditor, courseId: e.target.value })}
                                className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none"
                              >
                                {courses.map((c) => (
                                  <option key={c.id} value={c.id}>{lang === "ar" ? c.nameAr : c.nameEn}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-400 mb-1">{t("lessonOrder")}</label>
                              <input
                                type="number"
                                min="1"
                                max="100"
                                value={activeLessonEditor.order}
                                onChange={(e) => setActiveLessonEditor({ ...activeLessonEditor, order: Number(e.target.value) })}
                                className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">{t("lessonArTitle")}</label>
                            <input
                              type="text"
                              value={activeLessonEditor.titleAr}
                              onChange={(e) => setActiveLessonEditor({ ...activeLessonEditor, titleAr: e.target.value })}
                              required
                              className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">{t("lessonEnTitle")}</label>
                            <input
                              type="text"
                              value={activeLessonEditor.titleEn}
                              onChange={(e) => setActiveLessonEditor({ ...activeLessonEditor, titleEn: e.target.value })}
                              required
                              className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">{t("youtubeUrl")} (YouTube Link / ID)</label>
                            <input
                              type="text"
                              value={activeLessonEditor.videoUrl}
                              onChange={(e) => setActiveLessonEditor({ ...activeLessonEditor, videoUrl: e.target.value })}
                              required
                              className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none"
                            />
                          </div>

                          <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                            <button
                              type="button"
                              onClick={() => setActiveLessonEditor(null)}
                              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition"
                            >
                              {t("cancel")}
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl transition"
                            >
                              {t("save")}
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: STUDENTS ENROLLMENT & CONTROL */}
              {adminTab === "students" && (
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-4">
                    <h3 className="font-extrabold text-lg text-amber-400">{lang === "ar" ? "قائمة الطلاب وإدارة الوصول" : "Registered Students & Security Access"}</h3>
                    <button
                      onClick={() => setActiveStudentEditor({ id: "", code: "", password: "", nameAr: "", nameEn: "", enrolledCourses: courses.map(c => c.id), createdAt: new Date().toISOString() })}
                      className="px-4 py-2 bg-amber-500 text-slate-950 rounded-xl font-bold text-xs flex items-center gap-2 hover:bg-amber-600 transition"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{t("addStudent")}</span>
                    </button>
                  </div>

                  {/* Search box */}
                  <div className="relative w-full md:max-w-md">
                    <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder={t("searchStudent")}
                      value={searchStudentQuery}
                      onChange={(e) => setSearchStudentQuery(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl pl-11 pr-4 py-2.5 text-xs text-slate-200 outline-none"
                    />
                  </div>

                  {/* Students list */}
                  <div className="overflow-x-auto border border-slate-800 rounded-2xl bg-[#0b0f19]">
                    <table className="w-full text-xs text-right md:text-start">
                      <thead>
                        <tr className="bg-slate-900 border-b border-slate-800 text-slate-400 font-extrabold uppercase">
                          <th className="px-6 py-4">{t("studentCode")}</th>
                          <th className="px-6 py-4">{lang === "ar" ? "اسم الطالب" : "Student Name"}</th>
                          <th className="px-6 py-4">{t("password")}</th>
                          <th className="px-6 py-4">{lang === "ar" ? "الدورات المصرحة" : "Enrolled Courses"}</th>
                          <th className="px-6 py-4 text-center">{t("actions")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800 font-medium">
                        {filteredStudents.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                              {lang === "ar" ? "لا يوجد طلاب مضافين يطابقون البحث." : "No registered students matching current search."}
                            </td>
                          </tr>
                        ) : (
                          filteredStudents.map((student) => (
                            <tr key={student.code} className="hover:bg-slate-900/50">
                              <td className="px-6 py-4 font-bold text-amber-400 tracking-wider font-mono">{student.code}</td>
                              <td className="px-6 py-4">
                                <p className="font-bold text-slate-200">{student.nameAr}</p>
                                <p className="text-[10px] text-slate-500 mt-0.5">{student.nameEn}</p>
                              </td>
                              <td className="px-6 py-4 font-mono text-slate-400">
                                <div className="flex items-center gap-2">
                                  <span>{visiblePasswords[student.code] ? student.password : "••••••••"}</span>
                                  <button
                                    type="button"
                                    onClick={() => setVisiblePasswords(prev => ({ ...prev, [student.code]: !prev[student.code] }))}
                                    className="p-1 hover:bg-slate-800 rounded text-slate-500 hover:text-amber-400 transition"
                                    title={visiblePasswords[student.code] ? (lang === "ar" ? "إخفاء" : "Hide") : (lang === "ar" ? "إظهار" : "Show")}
                                  >
                                    {visiblePasswords[student.code] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                  </button>
                                </div>
                              </td>
                              <td className="px-6 py-4 text-slate-300">
                                <span className="bg-amber-500/10 text-amber-400 px-2.5 py-1 rounded-full text-[10px] font-bold">
                                  {student.enrolledCourses?.length || 0} / {courses.length}
                                </span>
                              </td>
                              <td className="px-6 py-4">
                                <div className="flex items-center justify-center gap-2">
                                  <button
                                    onClick={() => setActiveStudentEditor(student)}
                                    className="p-2 bg-slate-800 hover:bg-slate-700 text-amber-400 rounded-lg transition"
                                    title={t("edit")}
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteStudent(student.code)}
                                    className="p-2 bg-red-950/20 hover:bg-red-900/30 text-red-400 rounded-lg transition"
                                    title={t("delete")}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Student Editor modal overlay */}
                  {activeStudentEditor && (
                    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
                      <div className="bg-[#0e1626] border border-slate-800 rounded-3xl w-full max-w-lg p-6 lg:p-8 shadow-2xl relative">
                        <h4 className="font-extrabold text-lg text-amber-400 mb-6">{t("addStudent")}</h4>
                        <form onSubmit={handleSaveStudent} className="space-y-4 max-h-[80vh] overflow-y-auto pr-1">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="block text-xs font-semibold text-slate-400 mb-1">{t("studentCodeLabel")}</label>
                              <input
                                type="text"
                                placeholder="e.g., STU-102"
                                value={activeStudentEditor.code}
                                onChange={(e) => setActiveStudentEditor({ ...activeStudentEditor, code: e.target.value.trim().toUpperCase() })}
                                required
                                className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none font-mono"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-semibold text-slate-400 mb-1">{t("password")}</label>
                              <div className="relative">
                                <input
                                  type={showEditorPassword ? "text" : "password"}
                                  value={activeStudentEditor.password}
                                  onChange={(e) => setActiveStudentEditor({ ...activeStudentEditor, password: e.target.value.trim() })}
                                  autoComplete="new-password"
                                  required
                                  className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl pl-4 pr-10 py-2.5 text-xs text-slate-200 outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowEditorPassword(!showEditorPassword)}
                                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-amber-400 transition"
                                >
                                  {showEditorPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                              </div>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">{t("studentNameAr")}</label>
                            <input
                              type="text"
                              value={activeStudentEditor.nameAr}
                              onChange={(e) => setActiveStudentEditor({ ...activeStudentEditor, nameAr: e.target.value })}
                              required
                              className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-slate-400 mb-1">{t("studentNameEn")}</label>
                            <input
                              type="text"
                              value={activeStudentEditor.nameEn}
                              onChange={(e) => setActiveStudentEditor({ ...activeStudentEditor, nameEn: e.target.value })}
                              required
                              className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none"
                            />
                          </div>

                          {/* Access Checklist */}
                          <div className="space-y-2.5">
                            <div className="flex justify-between items-center">
                              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wide">{t("courseEnrollment")}</label>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => setActiveStudentEditor({ ...activeStudentEditor, enrolledCourses: courses.map(c => c.id) })}
                                  className="text-[10px] text-amber-500 font-bold hover:underline"
                                >
                                  {t("selectAll")}
                                </button>
                                <span className="text-slate-600 text-[10px]">|</span>
                                <button
                                  type="button"
                                  onClick={() => setActiveStudentEditor({ ...activeStudentEditor, enrolledCourses: [] })}
                                  className="text-[10px] text-slate-500 font-bold hover:underline"
                                >
                                  {t("deselectAll")}
                                </button>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 bg-slate-900 p-3.5 rounded-2xl border border-slate-850 max-h-48 overflow-y-auto">
                              {courses.map((course) => {
                                const checked = activeStudentEditor.enrolledCourses?.includes(course.id) || false;

                                return (
                                  <label key={course.id} className="flex items-center gap-2.5 p-1.5 hover:bg-slate-800/40 rounded-lg cursor-pointer text-xs">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => {
                                        let updated = [...(activeStudentEditor.enrolledCourses || [])];
                                        if (checked) {
                                          updated = updated.filter((id) => id !== course.id);
                                        } else {
                                          updated.push(course.id);
                                        }
                                        setActiveStudentEditor({ ...activeStudentEditor, enrolledCourses: updated });
                                      }}
                                      className="rounded bg-slate-950 border-slate-800 text-amber-500 focus:ring-amber-500"
                                    />
                                    <span className="truncate text-slate-300">{lang === "ar" ? course.nameAr : course.nameEn}</span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                            <button
                              type="button"
                              onClick={() => setActiveStudentEditor(null)}
                              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition"
                            >
                              {t("cancel")}
                            </button>
                            <button
                              type="submit"
                              className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl transition"
                            >
                              {t("save")}
                            </button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: COMPREHENSIVE PLATFORM SETTINGS */}
              {adminTab === "settings" && fullSettings && (
                <form onSubmit={handleSaveSettings} className="space-y-6">
                  <div className="border-b border-slate-800 pb-4">
                    <h3 className="font-extrabold text-lg text-amber-400">{t("settings")}</h3>
                    <p className="text-xs text-slate-500">{lang === "ar" ? "تحكم في إعدادات المنصة، الإعلانات، وكلمات المرور الإدارية للتحصين الكامل." : "Control global configurations, banners, and passwords to secure system interfaces."}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Platform name inputs */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                        {t("platformNameArLabel")}
                      </label>
                      <input
                        type="text"
                        value={fullSettings.platformNameAr || ""}
                        onChange={(e) => setFullSettings({ ...fullSettings, platformNameAr: e.target.value })}
                        required
                        className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                        {t("platformNameEnLabel")}
                      </label>
                      <input
                        type="text"
                        value={fullSettings.platformNameEn || ""}
                        onChange={(e) => setFullSettings({ ...fullSettings, platformNameEn: e.target.value })}
                        required
                        className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2.5 text-xs text-slate-200 outline-none"
                      />
                    </div>

                    {/* Announcement banners */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                        {t("announcementArLabel")}
                      </label>
                      <textarea
                        value={fullSettings.announcementAr || ""}
                        onChange={(e) => setFullSettings({ ...fullSettings, announcementAr: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2 text-xs text-slate-200 outline-none h-24 resize-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                        {t("announcementEnLabel")}
                      </label>
                      <textarea
                        value={fullSettings.announcementEn || ""}
                        onChange={(e) => setFullSettings({ ...fullSettings, announcementEn: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-4 py-2 text-xs text-slate-200 outline-none h-24 resize-none"
                      />
                    </div>

                    {/* Admin portal password */}
                    <div className="md:col-span-2">
                      <div className="p-4 bg-slate-900/60 border border-slate-800/80 rounded-2xl space-y-4">
                        <div className="flex items-center gap-2 text-amber-400">
                          <Lock className="w-4 h-4" />
                          <h4 className="font-extrabold text-xs uppercase tracking-wider">{t("adminPasswordLabel")}</h4>
                        </div>
                        <div className="relative">
                          <input
                            type={showSettingsPassword ? "text" : "password"}
                            value={fullSettings.adminPassword || ""}
                            onChange={(e) => setFullSettings({ ...fullSettings, adminPassword: e.target.value })}
                            autoComplete="new-password"
                            required
                            className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl pl-4 pr-10 py-2.5 text-xs text-slate-200 outline-none font-mono tracking-widest"
                          />
                          <button
                            type="button"
                            onClick={() => setShowSettingsPassword(!showSettingsPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-amber-400 transition"
                          >
                            {showSettingsPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-500">
                          {lang === "ar"
                            ? "تغيير كلمة المرور هذه يؤدي لتعديل مفتاح الدخول فورا على لوحة التحكم."
                            : "Changing this password alters the lock-screen credentials instantly."}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-800">
                    <button
                      type="submit"
                      className="px-6 py-3 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 text-slate-950 font-extrabold text-xs rounded-xl transition shadow-lg shadow-amber-500/10 uppercase tracking-widest"
                    >
                      {t("save")}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Modern Shield Footer */}
      <footer className="bg-slate-950 border-t border-slate-900 py-6 px-4 text-center mt-12 text-xs text-slate-500 font-semibold tracking-wide flex flex-col md:flex-row items-center justify-between gap-4 max-w-7xl w-full mx-auto">
        <div className="flex items-center gap-1.5 justify-center">
          <Layers className="w-3.5 h-3.5 text-amber-500" />
          <span>&copy; {new Date().getFullYear()} {platformTitle}. All Rights Reserved.</span>
        </div>
        <div className="flex items-center gap-3.5 justify-center text-[10px]">
          <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Secure Encryption Active</span>
          <span className="text-slate-700">|</span>
          <span className="flex items-center gap-1">Vulnerability Shield V2.4</span>
        </div>
      </footer>

      {/* Custom Non-blocking Delete Confirmation Modal */}
      {deleteConfirmation && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0e1626] border border-slate-800 rounded-3xl w-full max-w-md p-6 lg:p-8 shadow-2xl relative">
            <div className="flex items-center gap-3.5 mb-4 text-red-400">
              <div className="w-10 h-10 bg-red-500/10 rounded-xl flex items-center justify-center border border-red-500/20">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-slate-100">
                  {lang === "ar" ? "تأكيد الحذف النهائي" : "Confirm Permanent Deletion"}
                </h4>
                <p className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">
                  {lang === "ar" ? "إجراء غير قابل للتراجع" : "IRREVERSIBLE ACTION"}
                </p>
              </div>
            </div>
            
            <p className="text-xs text-slate-300 mb-6 leading-relaxed">
              {lang === "ar" 
                ? `هل أنت متأكد تمامًا من رغبتك في حذف "${deleteConfirmation.label}" نهائيًا من قاعدة البيانات؟`
                : `Are you absolutely sure you want to permanently delete "${deleteConfirmation.label}" from the database?`}
            </p>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteConfirmation(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-xl transition"
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                onClick={executeDelete}
                className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-bold text-xs rounded-xl transition shadow-lg shadow-red-500/10"
              >
                {lang === "ar" ? "تأكيد الحذف" : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
