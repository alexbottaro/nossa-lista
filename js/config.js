// =====================================================================
//  NOSSA LISTA — Configuração do Firebase
// =====================================================================
//  1. No console do Firebase: Configurações do projeto → Seus apps → Web
//  2. Copie os valores do "firebaseConfig" e cole abaixo.
//
//  Enquanto "apiKey" estiver vazio, o app abre em MODO DEMONSTRAÇÃO
//  (dados salvos só no aparelho, sem login e sem sincronização).
//
//  Essas chaves podem ficar públicas no GitHub: quem protege os dados
//  são as regras do Firestore (arquivo firestore.rules).
// =====================================================================

<script type="module">
  // Import the functions you need from the SDKs you need
  import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
  // TODO: Add SDKs for Firebase products that you want to use
  // https://firebase.google.com/docs/web/setup#available-libraries

  // Your web app's Firebase configuration
  const firebaseConfig = {
    apiKey: "AIzaSyDg-BbCS9cb26CZvXdjtF8bHqioeK3J27k",
    authDomain: "nossa-lista-a934e.firebaseapp.com",
    projectId: "nossa-lista-a934e",
    storageBucket: "nossa-lista-a934e.firebasestorage.app",
    messagingSenderId: "840920187454",
    appId: "1:840920187454:web:1a4b83ab062491395b476f"
  };

  // Initialize Firebase
  const app = initializeApp(firebaseConfig);
</script>