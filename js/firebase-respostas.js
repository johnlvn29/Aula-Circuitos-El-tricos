// Integração com Firebase Firestore e Firebase Auth com Google (SDK Modular v11)

import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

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

// 1. ENVIO DO FORMULÁRIO PELOS ESTUDANTES (index.html)
const studentForm = document.getElementById("studentActivityForm");
const submitBtn = document.getElementById("submitBtn");
const formFeedback = document.getElementById("formFeedback");

if (studentForm) {
  studentForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const payload = {
      nome: document.getElementById("studentName").value.trim(),
      turma: document.getElementById("studentClass").value,
      q1_semaforo_ohm1: document.getElementById("q1").value.trim(),
      q2_phet_ohm1: document.getElementById("q2").value,
      q3_ohm2_espessura: document.getElementById("q3").value.trim(),
      q4_potencia_led: document.getElementById("q4").value.trim(),
      q5_geradores_interna: document.getElementById("q5").value.trim(),
      enviadoEm: serverTimestamp()
    };

    submitBtn.disabled = true;
    submitBtn.textContent = "Enviando respostas...";
    formFeedback.className = "form-feedback";
    formFeedback.textContent = "";

    try {
      await addDoc(collection(db, COLLECTION_NAME), payload);
      formFeedback.className = "form-feedback success";
      formFeedback.textContent = "Respostas enviadas com sucesso! Obrigado pela participação.";
      studentForm.reset();
    } catch (error) {
      console.error("Erro ao salvar no Firestore:", error);
      formFeedback.className = "form-feedback error";
      formFeedback.textContent = "Não foi possível salvar suas respostas agora. Verifique sua conexão e tente novamente.";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Enviar respostas ao professor ✓";
    }
  });
}

// 2. PAINEL DO PROFESSOR COM LOGIN GOOGLE (professor.html)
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

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text || "";
  return div.innerHTML;
}

function renderResponses() {
  if (!responsesList) return;
  const selectedClass = filterClass ? filterClass.value : "TODAS";
  const filtered = selectedClass === "TODAS"
    ? cachedResponses
    : cachedResponses.filter((item) => item.turma === selectedClass);

  responsesCount.textContent = `Exibindo ${filtered.length} registro(s) encontrado(s).`;

  if (!filtered.length) {
    responsesList.innerHTML = "<p>Nenhuma resposta encontrada para este filtro.</p>";
    return;
  }

  responsesList.innerHTML = filtered.map((item) => `
    <article class="response-card">
      <div class="response-header">
        <strong>${escapeHtml(item.nome)}</strong>
        <span class="response-meta">${escapeHtml(item.turma)} • ${escapeHtml(item.dataFormatada)}</span>
      </div>
      <div class="response-item"><span>1. Semáforo e 1ª Lei de Ohm:</span> ${escapeHtml(item.q1_semaforo_ohm1)}</div>
      <div class="response-item"><span>2. PhET Lei de Ohm:</span> ${escapeHtml(item.q2_phet_ohm1)}</div>
      <div class="response-item"><span>3. 2ª Lei de Ohm (espessura):</span> ${escapeHtml(item.q3_ohm2_espessura)}</div>
      <div class="response-item"><span>4. Potência do LED:</span> ${escapeHtml(item.q4_potencia_led)}</div>
      <div class="response-item"><span>5. Geradores (resistência interna):</span> ${escapeHtml(item.q5_geradores_interna)}</div>
    </article>
  `).join("");
}

async function loadResponses() {
  if (!responsesList) return;
  responsesList.innerHTML = "<p>Carregando respostas do Firestore...</p>";
  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy("enviadoEm", "desc"));
    const snapshot = await getDocs(q);
    cachedResponses = snapshot.docs.map((doc) => {
      const data = doc.data();
      const dateObj = data.enviadoEm?.toDate ? data.enviadoEm.toDate() : null;
      return {
        id: doc.id,
        ...data,
        dataFormatada: dateObj
          ? dateObj.toLocaleString("pt-BR")
          : "Data indisponível"
      };
    });
    renderResponses();
  } catch (error) {
    console.error("Erro ao ler respostas:", error);
    responsesList.innerHTML = "<p>Erro ao carregar respostas. Confira sua conta Google e as regras do Firestore.</p>";
  }
}

if (googleLoginBtn) {
  onAuthStateChanged(auth, (user) => {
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
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Erro no login com Google:", error);
      authStatus.className = "form-feedback error";
      authStatus.textContent = "Não foi possível entrar com o Google. Verifique se o provedor Google está ativado no Firebase Auth e se o domínio está autorizado.";
    }
  });

  filterClass?.addEventListener("change", renderResponses);
  refreshBtn?.addEventListener("click", loadResponses);
  logoutBtn?.addEventListener("click", () => signOut(auth));

  exportCsvBtn?.addEventListener("click", () => {
    if (!cachedResponses.length) return;
    const headers = ["Data", "Nome", "Turma", "Q1_Semaforo", "Q2_Ohm1", "Q3_Ohm2", "Q4_Potencia", "Q5_Geradores"];
    const rows = cachedResponses.map((r) => [
      r.dataFormatada,
      r.nome,
      r.turma,
      r.q1_semaforo_ohm1,
      r.q2_phet_ohm1,
      r.q3_ohm2_espessura,
      r.q4_potencia_led,
      r.q5_geradores_interna
    ].map((val) => `"${String(val || "").replace(/"/g, '""')}"`).join(";"));

    const csvContent = "﻿" + [headers.join(";"), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "respostas-circuitos-eletricos.csv";
    a.click();
    URL.revokeObjectURL(url);
  });
}
