import { Navigate, Route, Routes } from "react-router";
import { LoginPage } from "./auth/login/page";
import { SignupPage } from "./auth/signup/page";
import { EmailTopicPage } from "./simulation/email/topic/page";
import { EmailPage } from "./simulation/email/page";
import { ChatLoadingPage } from "./simulation/chat/loading/page";
import { ChatPage } from "./simulation/chat/page";
import { SimulationResultPage } from "./simulation/result/page";
import { VocabularyPage } from "./vocabulary/page";
import { VocabularyQuizPage } from "./vocabulary/quiz/page";
import { SharePage } from "./share/page";
import { Layout } from "./components/Layout";
import { AdminKnowledgeCandidatesPage } from "./admin/knowledge-candidates/page";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/share/:token" element={<SharePage />} />

      <Route element={<Layout />}>
        <Route path="/simulation/email/topic" element={<EmailTopicPage />} />
        <Route path="/simulation/email" element={<EmailPage />} />
        <Route path="/simulation/chat/loading" element={<ChatLoadingPage />} />
        <Route path="/simulation/chat" element={<ChatPage />} />
        <Route path="/simulation/result" element={<SimulationResultPage />} />
        <Route path="/vocabulary" element={<VocabularyPage />} />
        <Route path="/vocabulary/quiz" element={<VocabularyQuizPage />} />
        <Route
          path="/admin/knowledge-candidates"
          element={<AdminKnowledgeCandidatesPage />}
        />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default App;
