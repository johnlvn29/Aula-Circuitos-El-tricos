// Firebase Firestore: questionários individuais e painel do professor
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, query, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBjGR1A2hIoKFLafx047EbC5jY0pEHHAI",
  authDomain: "circuitos-eletricos-939de.firebaseapp.com",
  projectId: "circuitos-eletricos-939de",
  storageBucket: "circuitos-eletricos-939de.firebasestorage.app",
  messagingSenderId: "1065105048141",
  appId: "1:1065105048141:web:7d06f48eb0eaf7dd2d9204",
  measurementId: "G-WTH1FZVF3N"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
const COLLECTION_NAME = "respostas_circuitos";

// Questionários das aulas individuais
const quizForm = document.getElementById("quizSubmissionForm");
if (quizForm) {
  quizForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const sendButton = document.getElementById("sendQuizResult");
    const feedback = document.getElementById("quizSaveFeedback");
    const questions = [...document.querySelectorAll(".quiz-question")];
    const answers = questions.map((question, index) => {
      const selected = question.querySelector("input:checked");
      return {
        questao: index + 1,
        enunciado: question.querySelector("legend")?.textContent?.trim() || "",
        resposta: selected?.parentElement?.textContent?.trim() || ""
      };
    });
    const scoreText = document.getElementById("quizResult")?.textContent || "";
    const scoreMatch = scoreText.match(/(\\d+) de (\\d+)/);
    const payload = {
      nome: document.getElementById("quizStudentName").value.trim(),
      turma: document.getElementById("quizStudentClass").value,
      aula: document.querySelector("main .hero h1")?.innerText?.replace(/\\s+/g, " ").trim() || document.title,
      tipoAtividade: "Questionário da aula",
      acertos: scoreMatch ? Number(scoreMatch[1]) : null,
      totalQuestoes: scoreMatch ? Number(scoreMatch[2]) : questions.length,
      respostas: answers,
      enviadoEm: serverTimestamp()
    };
    sendButton.disabled = true;
    sendButton.textContent = "Enviando...";
    feedback.textContent = "";
    try {
      await addDoc(collection(db, COLLECTION_NAME), payload);
      feedback.className = "form-feedback success";
      feedback.textContent = "Resultado enviado ao professor. Obrigado!";
      sendButton.textContent = "Resultado enviado ✓";
      sendButton.hidden = true;
    } catch (error) {
      console.error("Erro ao salvar questionário:", error);
      feedback.className = "form-feedback error";
      feedback.textContent = "Não foi possível enviar agora. Confira sua conexão e tente novamente.";
      sendButton.disabled = false;
      sendButton.textContent = "Tentar enviar novamente";
    }
  });
}

// Formulário investigativo geral da página inicial
const studentForm = document.getElementById("studentActivityForm");
if (studentForm) {
  studentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitBtn = document.getElementById("submitBtn");
    const formFeedback = document.getElementById("formFeedback");
    const payload = {
      nome: document.getElementById("studentName").value.trim(),
      turma: document.getElementById("studentClass").value,
      aula: "Roteiro investigativo geral",
      tipoAtividade: "Roteiro investigativo",
      q1_semaforo_ohm1: document.getElementById("q1").value.trim(),
      q2_phet_ohm1: document.getElementById("q2").value,
      q3_ohm2_espessura: document.getElementById("q3").value.trim(),
      q4_potencia_led: document.getElementById("q4").value.trim(),
      q5_geradores_interna: document.getElementById("q5").value.trim(),
      enviadoEm: serverTimestamp()
    };
    submitBtn.disabled = true;
    submitBtn.textContent = "Enviando respostas...";
    try {
      await addDoc(collection(db, COLLECTION_NAME), payload);
      formFeedback.className = "form-feedback success";
      formFeedback.textContent = "Respostas enviadas com sucesso!";
      studentForm.reset();
    } catch (error) {
      console.error("Erro ao salvar no Firestore:", error);
      formFeedback.className = "form-feedback error";
      formFeedback.textContent = "Não foi possível salvar suas respostas. Tente novamente.";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Enviar respostas ao professor ✓";
    }
  });
}

// Painel do professor
const googleLoginBtn = document.getElementById("googleLoginBtn");
const authBox = document.getElementById("authBox");
const authStatus = document.getElementById("authStatus");
const dashboardArea = document.getElementById("dashboardArea");
const responsesList = document.getElementById("responsesList");
const responsesCount = document.getElementById("responsesCount");
const filterClass = document.getElementById("filterClass");
const refreshBtn = document.getElementById("refreshBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const logoutBtn = document.getElementById("logoutBtn");
let cachedResponses = [];

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value == null ? "" : String(value);
  return div.innerHTML;
}
function renderResponses() {
  if (!responsesList) return;
  const selectedClass = filterClass?.value || "TODAS";
  const filtered = selectedClass === "TODAS" ? cachedResponses : cachedResponses.filter(item => item.turma === selectedClass);
  responsesCount.textContent = `Exibindo ${filtered.length} registro(s).`;
  if (!filtered.length) {
    responsesList.innerHTML = "<p>Nenhuma resposta encontrada para este filtro.</p>";
    return;
  }
  responsesList.innerHTML = filtered.map(item => {
    const responseDetails = Array.isArray(item.respostas)
      ? item.respostas.map(answer => `<div class="response-item"><span>${escapeHtml(answer.questao)}. ${escapeHtml(answer.enunciado)}</span><br>${escapeHtml(answer.resposta || "Não informado")}</div>`).join("")
      : [
          ["1. Semáforo e 1ª Lei de Ohm", item.q1_semaforo_ohm1],
          ["2. PhET Lei de Ohm", item.q2_phet_ohm1],
          ["3. 2ª Lei de Ohm", item.q3_ohm2_espessura],
          ["4. Potência do LED", item.q4_potencia_led],
          ["5. Geradores", item.q5_geradores_interna]
        ].filter(row => row[1]).map(row => `<div class="response-item"><span>${escapeHtml(row[0])}:</span> ${escapeHtml(row[1])}</div>`).join("");
    return `<article class="response-card">
      <div class="response-header">
        <strong>${escapeHtml(item.nome)}</strong>
        <span class="response-meta">${escapeHtml(item.turma)} • ${escapeHtml(item.aula || "Atividade")} • ${escapeHtml(item.dataFormatada)}</span>
      </div>
      <p><strong>${escapeHtml(item.tipoAtividade || "Atividade")}</strong> ${item.acertos != null ? `— ${escapeHtml(item.acertos)} de ${escapeHtml(item.totalQuestoes)} acertos` : ""}</p>
      ${responseDetails}
    </article>`;
  }).join("");
}
async function loadResponses() {
  if (!responsesList) return;
  responsesList.innerHTML = "<p>Carregando respostas...</p>";
  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy("enviadoEm", "desc"));
    const snapshot = await getDocs(q);
    cachedResponses = snapshot.docs.map(doc => {
      const data = doc.data();
      const dateObj = data.enviadoEm?.toDate ? data.enviadoEm.toDate() : null;
      return { id: doc.id, ...data, dataFormatada: dateObj ? dateObj.toLocaleString("pt-BR") : "Data indisponível" };
    });
    renderResponses();
  } catch (error) {
    console.error("Erro ao ler respostas:", error);
    responsesList.innerHTML = "<p>Erro ao carregar respostas. Confira a conta Google e as regras do Firestore.</p>";
  }
}
if (googleLoginBtn) {
  onAuthStateChanged(auth, user => {
    if (user) {
      authBox.hidden = true;
      dashboardArea.hidden = false;
      loadResponses();
    } else {
      authBox.hidden = false;
      dashboardArea.hidden = true;
    }
  });
  googleLoginBtn.addEventListener("click", async () => {
    authStatus.className = "form-feedback";
    authStatus.textContent = "";
    try { await signInWithPopup(auth, googleProvider); }
    catch (error) {
      console.error("Erro no login com Google:", error);
      authStatus.className = "form-feedback error";
      authStatus.textContent = "Não foi possível entrar com o Google. Confira o Firebase Authentication e os domínios autorizados.";
    }
  });
  filterClass?.addEventListener("change", renderResponses);
  refreshBtn?.addEventListener("click", loadResponses);
  logoutBtn?.addEventListener("click", () => signOut(auth));
  exportCsvBtn?.addEventListener("click", () => {
    if (!cachedResponses.length) return;
    const rows = [["Data","Nome","Turma","Aula","Tipo","Acertos","Total","Respostas"]];
    cachedResponses.forEach(item => rows.push([
      item.dataFormatada, item.nome, item.turma, item.aula, item.tipoAtividade,
      item.acertos ?? "", item.totalQuestoes ?? "",
      Array.isArray(item.respostas) ? item.respostas.map(a => `${a.questao}) ${a.resposta}`).join(" | ") : [item.q1_semaforo_ohm1,item.q2_phet_ohm1,item.q3_ohm2_espessura,item.q4_potencia_led,item.q5_geradores_interna].filter(Boolean).join(" | ")
    ]));
    const csv = "\uFEFF" + rows.map(row => row.map(value => `"${String(value ?? "").replace(/"/g,'""')}"`).join(";")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], {type:"text/csv;charset=utf-8;"}));
    const a = document.createElement("a");
    a.href = url; a.download = "respostas-circuitos-eletricos.csv"; a.click();
    URL.revokeObjectURL(url);
  });
}
