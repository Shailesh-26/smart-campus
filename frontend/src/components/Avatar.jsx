const SIZE_CLASSES = {
  sm: "w-8 h-8 text-xs",   // DashboardLayout sidebar/topbar
  md: "w-9 h-9 text-xs",   // Users list rows
  lg: "w-16 h-16 text-xl", // Profile identity card
};

function Avatar({ name, email, size = "md" }) {
  const initials = name
    ? name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : email?.slice(0, 2).toUpperCase();

  return (
    <div className={`${SIZE_CLASSES[size] || SIZE_CLASSES.md} rounded-full bg-brand-600 text-white flex items-center justify-center font-bold flex-shrink-0`}>
      {initials}
    </div>
  );
}

export default Avatar;