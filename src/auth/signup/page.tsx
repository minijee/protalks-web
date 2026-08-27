import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { AuthForm, type AuthField } from "../components/AuthForm";
import { LockIcon } from "../components/LockIcon";
import { MailIcon } from "../components/MailIcon";
import { UserIcon } from "../components/UserIcon";
import type { SignupData } from "../type";
import Sparkle from "../components/Sparkle";
import { signUp, signIn } from "../service/cognito";
import { translateAuthError } from "../service/authErrors";
import logo from "../../assets/logo-large.png";

const signupFields: AuthField<SignupData>[] = [
  {
    name: "email",
    type: "email",
    label: "이메일",
    placeholder: "이메일을 입력하세요",
    icon: <MailIcon />,
    autoComplete: "email",
    required: true,
  },
  {
    name: "password",
    type: "password",
    label: "비밀번호",
    placeholder: "비밀번호를 입력하세요",
    icon: <LockIcon />,
    required: true,
  },
  {
    name: "nickname",
    type: "text",
    label: "닉네임",
    placeholder: "닉네임을 입력하세요",
    icon: <UserIcon />,
    required: true,
  },
];

export const SignupPage = () => {
  const [values, setValues] = useState<SignupData>({
    email: "",
    password: "",
    nickname: "",
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleChange = (name: keyof SignupData, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      await signUp(values);
      // 가입 직후 바로 로그인까지 처리 (Pre sign-up 트리거로 이메일 인증코드 단계 생략됨)
      const idToken = await signIn(values);
      localStorage.setItem("token", idToken);
      navigate("/simulation/email/topic");
    } catch (err) {
      setErrorMessage(translateAuthError(err, "회원가입에 실패했습니다."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center overflow-hidden bg-[radial-gradient(circle_at_18%_25%,rgba(223,236,255,0.62),transparent_28%),linear-gradient(135deg,#fbfdff_0%,#f5f9ff_100%)] p-4 sm:p-8">
      <section
        className="relative grid min-h-[calc(100vh-2rem)] w-full max-w-[980px] items-center rounded-[20px] border border-[#c7d9f6] bg-white/95 shadow-[0_24px_70px_rgba(39,92,163,0.13)] sm:min-h-[650px]"
        aria-labelledby="signup-title"
      >
        <img
          src={logo}
          alt="ProTalks"
          className="absolute top-6 right-7 h-7 w-auto object-contain sm:top-8 sm:right-9 sm:h-8"
        />
        <div className="grid grid-cols-1 items-center px-7 py-13 md:grid-cols-[minmax(360px,1.15fr)_minmax(280px,0.85fr)] md:gap-18 md:px-[90px] md:py-19">
          <div className="mx-auto w-full max-w-[430px]">
            <div className="relative w-fit">
              <h1
                id="signup-title"
                className="text-[34px] leading-[1.25] font-extrabold tracking-[-0.045em] text-[#101828] sm:text-[clamp(36px,4vw,52px)]"
              >
                회원가입
              </h1>
              <Sparkle className="absolute top-[19px] -right-9 size-5 stroke-[#1671ff] stroke-[1.5] sm:-right-14 sm:size-6" />
              <br />
              회원가입을 통해 회사생활 연습을 시작해보세요.
            </div>
          </div>
          <div className="mx-auto w-full max-w-[430px]">
            {errorMessage && (
              <p className="mb-3 text-sm font-medium text-red-500">
                {errorMessage}
              </p>
            )}

            <AuthForm<SignupData>
              fields={signupFields}
              values={values}
              buttonText={isSubmitting ? "가입 중..." : "회원가입하기"}
              onChange={handleChange}
              onSubmit={handleSubmit}
            />
            <Link
              className="mx-auto mt-1 block w-fit px-2 py-1.5 text-[13px] font-bold text-[#0868f5]"
              to="/login"
            >
              이미 회원이신가요? 로그인 하기
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
};
