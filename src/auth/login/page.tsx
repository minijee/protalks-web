import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { AuthForm, type AuthField } from "../components/AuthForm";
import { LockIcon } from "../components/LockIcon";
import { MailIcon } from "../components/MailIcon";
import Sparkle from "../components/Sparkle";
import type { LoginFormData } from "../type";
import { signIn } from "../service/cognito";
import { translateAuthError } from "../service/authErrors";
import logo from "../../assets/logo-large.png";

// JWT의 payload(두 번째 세그먼트)만 base64url 디코드해서 cognito:groups에 "Admins"가 있는지 확인.
// 서명 검증은 하지 않음(어차피 이 값은 화면 이동 방향만 결정 — 실제 관리자 API 접근 권한은
// API Gateway의 cognito-jwt-auth 권한 부여자가 서버 쪽에서 다시 검증하므로 프론트에서 위조해도 의미 없음).
const isAdminToken = (idToken: string) => {
  try {
    const payloadSegment = idToken.split(".")[1];
    const normalized = payloadSegment.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "=",
    );
    const payload = JSON.parse(atob(padded));
    const groups: string[] = payload["cognito:groups"] ?? [];
    return groups.includes("Admins");
  } catch {
    return false;
  }
};

const loginFields: AuthField<LoginFormData>[] = [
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
    autoComplete: "current-password",
    required: true,
  },
];

export const LoginPage = () => {
  const [values, setValues] = useState<LoginFormData>({
    email: "",
    password: "",
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleChange = (name: keyof LoginFormData, value: string) => {
    setValues((previousValues) => ({
      ...previousValues,
      [name]: value,
    }));
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const idToken = await signIn(values);
      localStorage.setItem("token", idToken);
      // 관리자(Admins 그룹) 계정이면 관리자 페이지로, 아니면 기존처럼 랜덤 시뮬레이션으로 이동.
      // JWT의 cognito:groups 클레임은 로그인 시점에 이미 서버(Cognito)가 발급한 값이라
      // 별도 API 호출 없이 토큰 payload만 디코드하면 됨.
      navigate(
        isAdminToken(idToken)
          ? "/admin/knowledge-candidates"
          : "/simulation/email/topic",
      );
    } catch (err) {
      setErrorMessage(translateAuthError(err, "로그인에 실패했습니다."));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-screen place-items-center overflow-hidden bg-[radial-gradient(circle_at_18%_25%,rgba(223,236,255,0.62),transparent_28%),linear-gradient(135deg,#fbfdff_0%,#f5f9ff_100%)] p-4 sm:p-8">
      <section
        className="relative grid min-h-[calc(100vh-2rem)] w-full max-w-[980px] items-center rounded-[20px] border border-[#c7d9f6] bg-white/95 shadow-[0_24px_70px_rgba(39,92,163,0.13)] sm:min-h-[650px]"
        aria-labelledby="login-title"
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
                id="login-title"
                className="text-[34px] leading-[1.25] font-extrabold tracking-[-0.045em] text-[#101828] sm:text-[clamp(36px,4vw,52px)]"
              >
                회사 언어,
                <br />
                나의 커리어 무기!
              </h1>
              <Sparkle className="absolute top-[19px] -right-9 size-5 stroke-[#1671ff] stroke-[1.5] sm:-right-14 sm:size-6" />
            </div>

            <p className="mt-[22px] mb-8 text-base leading-[1.65] font-medium tracking-[-0.025em] text-[#45556c]">
              실전 업무 커뮤니케이션을 연습하고
              <br />
              나의 회사 언어 레벨을 확인해보세요.
            </p>

            {errorMessage && (
              <p className="mb-3 text-sm font-medium text-red-500">
                {errorMessage}
              </p>
            )}

            <AuthForm<LoginFormData>
              fields={loginFields}
              values={values}
              buttonText={
                isSubmitting ? "로그인 중..." : "회사생활 연습 시작하기"
              }
              onChange={handleChange}
              onSubmit={handleSubmit}
            />
            <Link
              className="mx-auto mt-1 block w-fit px-2 py-1.5 text-[13px] font-bold text-[#0868f5]"
              to="/signup"
            >
              회원가입 하기
            </Link>
          </div>

          <aside
            className="relative hidden min-h-[390px] md:block"
            aria-label="오늘의 한마디"
          >
            <div
              className="absolute top-7 right-0 h-[38px] w-[82px]"
              aria-hidden="true"
            >
              <span className="absolute bottom-0 left-[5px] h-[22px] w-[65px] rounded-[50%] border border-[#b9d4ff] bg-[#eef6ff]" />
              <span className="absolute bottom-[7px] left-[25px] h-[26px] w-[31px] rounded-[50%] border border-[#b9d4ff] bg-[#eef6ff]" />
              <span className="absolute bottom-[5px] left-[45px] h-[23px] w-7 rounded-[50%] border border-[#b9d4ff] bg-[#eef6ff]" />
            </div>

            <Sparkle className="absolute top-[45px] -left-7.5 size-[31px] stroke-[#1671ff] stroke-[1.35]" />

            <div className="absolute top-28 left-2.5 min-h-[250px] w-[250px] rotate-[2.2deg] rounded-sm border border-[#f0b62c] bg-linear-to-br from-[#fff9dd] to-[#fff4c7] px-[30px] pt-[50px] pb-[30px] shadow-[14px_16px_25px_rgba(69,84,112,0.16)]">
              <div
                className="absolute -top-7 right-[49px] h-12 w-[17px] rotate-[19deg] rounded-xl border-[3px] border-[#303b4e] after:absolute after:inset-x-[3px] after:top-1 after:bottom-2 after:rounded-b-lg after:border after:border-t-0 after:border-[#303b4e]"
                aria-hidden="true"
              />
              <h2 className="mb-6.5 text-xl font-extrabold tracking-[-0.04em] text-[#202b3c]">
                오늘의 한마디
              </h2>
              <p className="text-base leading-[1.8] font-semibold tracking-[-0.04em] text-[#344054]">
                작은 표현 하나가
                <br />
                일을 크게 바꿔요! <span>🙂</span>
              </p>
              <Sparkle className="absolute right-[18px] bottom-[15px] size-[31px] -rotate-2 stroke-[#1671ff] stroke-[1.35]" />
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
};
