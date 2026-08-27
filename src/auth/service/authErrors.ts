// src/service/authErrors.ts — amazon-cognito-identity-js가 던지는 에러(영문)를 한글 문구로 변환.
// 로그인/회원가입 페이지 둘 다 이 함수를 통해서만 에러 메시지를 화면에 노출하도록 통일.
//
// amazon-cognito-identity-js는 실패 시 AWS Cognito의 에러를 그대로 넘겨주는데, 이 에러 객체의
// `name`(예: "NotAuthorizedException")으로 종류를 구분할 수 있음 — err.message는 항상 영어라 그대로
// 쓰면 안 되고, name 기준으로 미리 준비한 한글 문구로 바꿔서 보여줘야 함.
const ERROR_MESSAGES: Record<string, string> = {
  // 로그인
  NotAuthorizedException: "이메일 또는 비밀번호가 올바르지 않습니다.",
  UserNotFoundException: "가입되지 않은 이메일입니다.",
  UserNotConfirmedException: "이메일 인증이 완료되지 않은 계정입니다.",
  PasswordResetRequiredException: "비밀번호 재설정이 필요한 계정입니다.",

  // 회원가입
  UsernameExistsException: "이미 가입된 이메일입니다.",
  InvalidPasswordException:
    "비밀번호 조건을 만족하지 않습니다. 영문 대/소문자, 숫자, 특수문자를 포함해 8자 이상으로 입력해주세요.",
  InvalidParameterException:
    "입력하신 정보가 올바르지 않습니다. 다시 확인해주세요.",

  // 인증 코드 관련(이메일 인증 단계를 쓰게 되는 경우 대비)
  CodeMismatchException: "인증 코드가 일치하지 않습니다.",
  ExpiredCodeException: "인증 코드가 만료되었습니다. 다시 요청해주세요.",

  // 공통
  LimitExceededException: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.",
  TooManyRequestsException: "요청이 너무 많습니다. 잠시 후 다시 시도해주세요.",
  TooManyFailedAttemptsException:
    "시도 횟수를 초과했습니다. 잠시 후 다시 시도해주세요.",
  NetworkError: "네트워크 연결을 확인해주세요.",
};

export const translateAuthError = (err: unknown, fallback: string): string => {
  if (err && typeof err === "object" && "name" in err) {
    const name = (err as { name?: string }).name;
    if (name && ERROR_MESSAGES[name]) return ERROR_MESSAGES[name];
  }
  return fallback;
};
