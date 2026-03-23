import { Link } from 'react-router-dom';

const roles = [
  {
    to: '/admin',
    title: 'Admin Panel',
    description: 'Guruhlar, testlar va davomatni boshqarish',
    color: 'primary',
    icon: '⚙️',
  },
  {
    to: '/student',
    title: "O'quvchi Paneli",
    description: "Test topshirish va natijani ko'rish",
    color: 'success',
    icon: '📚',
  },
  {
    to: '/parent',
    title: "Ota-ona Paneli",
    description: "Farzandingizning natijalari va davomati",
    color: 'parent',
    icon: '👨‍👩‍👧',
  },
];

const colorClasses = {
  primary: 'from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 shadow-indigo-200',
  success: 'from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 shadow-emerald-200',
  parent: 'from-violet-500 to-violet-600 hover:from-violet-600 hover:to-violet-700 shadow-violet-200',
};

export default function Landing() {
  return (
    <div className="w-full max-w-lg mx-auto animate-fade-in">
      <div className="text-center mb-10">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-800 tracking-tight mb-2">
          Abituriyent Tizimi
        </h1>
        <p className="text-slate-500 text-base sm:text-lg">
          Guruhlar, testlar va davomat boshqaruvi
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {roles.map((role) => (
          <Link
            key={role.to}
            to={role.to}
            className={`
              group block p-6 rounded-2xl bg-gradient-to-br ${colorClasses[role.color]}
              text-white font-bold text-lg shadow-lg hover:shadow-xl
              transition-all duration-300 active:scale-[0.99]
              border border-white/10
            `}
          >
            <span className="flex items-center gap-4">
              <span className="text-3xl opacity-90">{role.icon}</span>
              <span className="flex-1 text-left">
                <span className="block">{role.title}</span>
                <span className="block text-white/80 text-sm font-medium mt-0.5">
                  {role.description}
                </span>
              </span>
              <span className="text-2xl opacity-70 group-hover:translate-x-1 transition-transform">→</span>
            </span>
          </Link>
        ))}
      </div>

      <p className="text-center text-slate-400 text-sm mt-8">
        Tizimga kirish uchun yuqoridagi panelni tanlang.
      </p>
    </div>
  );
}
