import { Link, useNavigate } from "react-router";
import { signOut } from "../auth/service/cognito";
import protalksLogo from "../assets/logo-small.png";

export const Header = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    signOut();
    navigate("/login");
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-[#d7e3f4] bg-white/95 px-6 backdrop-blur sm:px-9">
      <Link to="/simulation/email/topic" className="flex items-center">
        <img
          src={protalksLogo}
          alt="ProTalks"
          className="h-8 w-auto select-none sm:h-9"
          draggable={false}
        />
      </Link>
      <button
        type="button"
        onClick={handleLogout}
        className="rounded-full border border-[#c7d9f6] bg-white px-4 py-2 text-xs font-bold text-[#5d6b7e] shadow-[0_2px_8px_rgba(39,92,163,0.08)] transition hover:bg-[#f3f8ff]"
      >
        로그아웃
      </button>
    </header>
  );
};
