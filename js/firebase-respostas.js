// Integração com Firebase Firestore e Firebase Auth com Google (SDK Modular v11)
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, query, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBjGR1A2hIoKFLaFgxO47EbC5jY0pEHhAI",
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
const COLLECTION_NAME = "respostas_circuitos";

function escapeHtml(value) {
  const div = document.createElement("div");
  div.textContent = value == null ? "" : String(value);
  return div.innerHTML;
}

// Formulário investigativo da página inicial
const studentForm = document.getElementById("studentActivityForm");
if (studentForm) {
  studentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitBtn = document.getElementById("submitBtn");
    const feedback = document.getElementById("formFeedback");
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
      feedback.className = "form-feedback success";
      feedback.textContent = "Respostas enviadas com sucesso!";
      studentForm.reset();
    } catch (error) {
      console.error("Erro ao salvar no Firestore:", error);
      feedback.className = "form-feedback error";
      feedback.textContent = "Não foi possível salvar suas respostas. Tente novamente.";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Enviar respostas ✓";
    }
  });
}

// Questionários de cada tópico: registra identificação, respostas, correção e data.
const topicQuizForm = document.getElementById("topicQuizForm");
if (topicQuizForm) {
  topicQuizForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitBtn = topicQuizForm.querySelector('button[type="submit"]');
    const resetBtn = document.getElementById("resetQuiz");
    const result = document.getElementById("quizResult");
    const feedback = document.getElementById("quizSaveFeedback");
    const questions = [...topicQuizForm.querySelectorAll(".quiz-question")];
    const answers = [];
    let score = 0;
    let unanswered = false;

    questions.forEach((question, index) => {
      const selected = question.querySelector("input:checked");
      const feedbackLine = question.querySelector(".feedback");
      const correctIndex = question.dataset.answer;
      const labels = [...question.querySelectorAll("label")];
      if (!selected) {
        unanswered = true;
        if (feedbackLine) {
          feedbackLine.textContent = "Escolha uma alternativa para esta questão.";
          feedbackLine.className = "feedback incorrect";
        }
        return;
      }
      const isCorrect = selected.value === correctIndex;
      if (isCorrect) score++;
      if (feedbackLine) {
        feedbackLine.textContent = (isCorrect ? "Correto! " : "Incorreto. ") + (question.dataset.explanation || "");
        feedbackLine.className = isCorrect ? "feedback correct" : "feedback incorrect";
      }
      answers.push({
        questao: index + 1,
        enunciado: question.querySelector("legend")?.textContent.trim() || "",
        resposta: selected.parentElement?.textContent.trim() || labels.find(label => label.querySelector("input")?.value === selected.value)?.textContent.trim() || "",
        respostaSelecionada: selected.value,
        respostaCorreta: correctIndex,
        correta: isCorrect,
        explicacao: question.dataset.explanation || ""
      });
    });

    if (unanswered) {
      result.textContent = "Responda a todas as questões antes de enviar.";
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Enviando resultado...";
    feedback.className = "form-feedback";
    feedback.textContent = "";
    try {
      await addDoc(collection(db, COLLECTION_NAME), {
        nome: document.getElementById("quizStudentName").value.trim(),
        turma: document.getElementById("quizStudentClass").value,
        aula: topicQuizForm.dataset.topic || document.title,
        tipoAtividade: "Questionário do tópico",
        acertos: score,
        totalQuestoes: questions.length,
        respostas: answers,
        enviadoEm: serverTimestamp()
      });
      result.textContent = `Você acertou ${score} de ${questions.length} questões.`;
      feedback.className = "form-feedback success";
      feedback.textContent = "Resultado enviado e armazenado para consulta do professor. Obrigado!";
      submitBtn.hidden = true;
      if (resetBtn) resetBtn.hidden = false;
    } catch (error) {
      console.error("Erro ao salvar o questionário:", error);
      feedback.className = "form-feedback error";
      feedback.textContent = "Não foi possível armazenar suas respostas. Confira sua conexão e tente novamente.";
      submitBtn.disabled = false;
      submitBtn.textContent = "Tentar enviar novamente";
    }
  });
}

// Painel do professor
const teacherLoginForm = document.getElementById("teacherLoginForm");
const teacherEmail = document.getElementById("teacherEmail");
const teacherPassword = document.getElementById("teacherPassword");
const authBox = document.getElementById("authBox");
const authStatus = document.getElementById("authStatus");
const dashboardArea = document.getElementById("dashboardArea");
const responsesList = document.getElementById("responsesList");
const responsesCount = document.getElementById("responsesCount");
const filterClass = document.getElementById("filterClass");
const filterStudent = document.getElementById("filterStudent");
const filterTopic = document.getElementById("filterTopic");
const refreshBtn = document.getElementById("refreshBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const logoutBtn = document.getElementById("logoutBtn");
let cachedResponses = [];

function renderResponses() {
  if (!responsesList) return;
  const selectedClass = filterClass?.value || "TODAS";
  const selectedStudent = (filterStudent?.value || "").trim().toLocaleLowerCase("pt-BR");
  const selectedTopic = filterTopic?.value || "TODOS";
  const filtered = cachedResponses.filter(item =>
    (selectedClass === "TODAS" || item.turma === selectedClass) &&
    (!selectedStudent || String(item.nome || "").toLocaleLowerCase("pt-BR").includes(selectedStudent)) &&
    (selectedTopic === "TODOS" || (item.aula || "Atividade") === selectedTopic)
  );
  responsesCount.textContent = `Exibindo ${filtered.length} registro(s) encontrado(s).`;
  if (!filtered.length) {
    responsesList.innerHTML = "<p>Nenhuma resposta encontrada para este filtro.</p>";
    return;
  }
  responsesList.innerHTML = filtered.map(item => {
    const details = Array.isArray(item.respostas)
      ? item.respostas.map(answer => `<div class="response-item"><span>${escapeHtml(answer.questao)}. ${escapeHtml(answer.enunciado)}</span><br><strong>Resposta:</strong> ${escapeHtml(answer.resposta)} <span>— ${answer.correta ? "Correta" : "Incorreta"}</span></div>`).join("")
      : [
          ["1. Semáforo e 1ª Lei de Ohm", item.q1_semaforo_ohm1],
          ["2. PhET Lei de Ohm", item.q2_phet_ohm1],
          ["3. 2ª Lei de Ohm", item.q3_ohm2_espessura],
          ["4. Potência do LED", item.q4_potencia_led],
          ["5. Geradores", item.q5_geradores_interna]
        ].filter(row => row[1]).map(row => `<div class="response-item"><span>${escapeHtml(row[0])}:</span> ${escapeHtml(row[1])}</div>`).join("");
    return `<article class="response-card">
      <div class="response-header"><strong>${escapeHtml(item.nome)}</strong><span class="response-meta">${escapeHtml(item.turma)} • ${escapeHtml(item.aula || "Atividade")} • ${escapeHtml(item.dataFormatada)}</span></div>
      <p><strong>${escapeHtml(item.tipoAtividade || "Atividade")}</strong> ${item.acertos != null ? `— ${escapeHtml(item.acertos)} de ${escapeHtml(item.totalQuestoes)} acertos` : ""}</p>
      ${details}
    </article>`;
  }).join("");
}
async function loadResponses() {
  if (!responsesList) return;
  responsesList.innerHTML = "<p>Carregando respostas do Firestore...</p>";
  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy("enviadoEm", "desc"));
    const snapshot = await getDocs(q);
    cachedResponses = snapshot.docs.map(doc => {
      const data = doc.data();
      const dateObj = data.enviadoEm?.toDate ? data.enviadoEm.toDate() : null;
      return {...data, id: doc.id, dataFormatada: dateObj ? dateObj.toLocaleString("pt-BR") : "Data indisponível"};
    });
    populateFilters();
    renderResponses();
  } catch (error) {
    console.error("Erro ao carregar respostas:", error);
    responsesList.innerHTML = "<p>Erro ao carregar respostas. Confira a conta Google e as regras do Firestore.</p>";
  }
}
function populateFilters() {
  if (filterClass) {
    const current = filterClass.value || "TODAS";
    const classes = [...new Set(cachedResponses.map(item => item.turma).filter(Boolean))].sort((a,b) => a.localeCompare(b, "pt-BR"));
    filterClass.innerHTML = '<option value="TODAS">Todas as turmas</option>' + classes.map(value => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("");
    filterClass.value = classes.includes(current) ? current : "TODAS";
  }
  if (filterTopic) {
    const current = filterTopic.value || "TODOS";
    const topics = [...new Set(cachedResponses.map(item => item.aula || "Atividade"))].sort((a,b) => a.localeCompare(b, "pt-BR"));
    filterTopic.innerHTML = '<option value="TODOS">Todos os conteúdos</option>' + topics.map(value => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("");
    filterTopic.value = topics.includes(current) ? current : "TODOS";
  }
}

if (teacherLoginForm) {
  onAuthStateChanged(auth, async user => {
    if (user && user.email?.toLowerCase() === "johnlvn29@gmail.com") {
      authBox.hidden = true;
      dashboardArea.hidden = false;
      if (authStatus) authStatus.textContent = "";
      await loadResponses();
    } else {
      dashboardArea.hidden = true;
      authBox.hidden = false;
      if (user) {
        authStatus.className = "form-feedback error";
        authStatus.textContent = "Esta conta não tem autorização para acessar o painel.";
        await signOut(auth);
      }
    }
  });
  teacherLoginForm.addEventListener("submit", async event => {
    event.preventDefault();
    authStatus.className = "form-feedback";
    authStatus.textContent = "";
    const submitBtn = teacherLoginForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = "Entrando...";
    try {
      await signInWithEmailAndPassword(auth, teacherEmail.value.trim(), teacherPassword.value);
      teacherPassword.value = "";
    } catch (error) {
      console.error("Erro no login do professor:", error);
      const messages = {
        "auth/invalid-email": "O formato do e-mail é inválido.",
        "auth/missing-password": "Digite sua senha.",
        "auth/invalid-credential": "E-mail ou senha incorretos.",
        "auth/user-not-found": "Não encontramos uma conta com esse e-mail.",
        "auth/wrong-password": "Senha incorreta.",
        "auth/too-many-requests": "Muitas tentativas. Aguarde um pouco e tente novamente.",
        "auth/operation-not-allowed": "O método E-mail/senha não está habilitado no Firebase.",
        "auth/network-request-failed": "Falha de conexão. Verifique sua internet."
      };
      const code = error?.code || "erro-desconhecido";
      authStatus.className = "form-feedback error";
      authStatus.textContent = (messages[code] || "Não foi possível entrar.") + " Código: " + code;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Entrar";
    }
  });
  filterClass?.addEventListener("change", renderResponses);
  filterStudent?.addEventListener("input", renderResponses);
  filterTopic?.addEventListener("change", renderResponses);
  refreshBtn?.addEventListener("click", loadResponses);
  logoutBtn?.addEventListener("click", () => signOut(auth));
  exportCsvBtn?.addEventListener("click", () => {
    const selectedClass = filterClass?.value || "TODAS";
    const selectedStudent = (filterStudent?.value || "").trim().toLocaleLowerCase("pt-BR");
    const selectedTopic = filterTopic?.value || "TODOS";
    const exportResponses = cachedResponses.filter(item =>
      (selectedClass === "TODAS" || item.turma === selectedClass) &&
      (!selectedStudent || String(item.nome || "").toLocaleLowerCase("pt-BR").includes(selectedStudent)) &&
      (selectedTopic === "TODOS" || (item.aula || "Atividade") === selectedTopic)
    );
    if (!exportResponses.length) return;
    const headers = ["Data","Nome","Turma","Aula","Tipo","Acertos","Total","Respostas"];
    const rows = exportResponses.map(item => [
      item.dataFormatada, item.nome, item.turma, item.aula, item.tipoAtividade,
      item.acertos ?? "", item.totalQuestoes ?? "",
      Array.isArray(item.respostas) ? item.respostas.map(a => `${a.questao}) ${a.resposta}`).join(" | ") :
        [item.q1_semaforo_ohm1,item.q2_phet_ohm1,item.q3_ohm2_espessura,item.q4_potencia_led,item.q5_geradores_interna].filter(Boolean).join(" | ")
    ].map(value => `"${String(value ?? "").replace(/"/g,'""')}"`).join(";"));
    const csv = "\uFEFF" + [headers.join(";"), ...rows].join("\n");
    const url = URL.createObjectURL(new Blob([csv], {type:"text/csv;charset=utf-8;"}));
    const a = document.createElement("a");
    a.href = url; a.download = "respostas-circuitos-eletricos.csv"; a.click();
    URL.revokeObjectURL(url);
  });
}
