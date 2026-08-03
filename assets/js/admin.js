document.addEventListener("DOMContentLoaded", async () => {
  const store = window.PortailStore;

  const state = {
    documents: [],
    announcements: [],
    delegateProfile: null,
  };

  const elements = {
    gate: document.getElementById("admin-gate"),
    configWarning: document.getElementById("admin-config-warning"),
    loginCard: document.getElementById("admin-login-card"),
    registerCard: document.getElementById("admin-register-card"),
    setupCard: document.getElementById("admin-setup-card"),
    app: document.getElementById("admin-app"),
    loginForm: document.getElementById("admin-login-form"),
    loginError: document.getElementById("login-error"),
    registerForm: document.getElementById("admin-register-form"),
    registerError: document.getElementById("register-error"),
    registerSuccess: document.getElementById("register-success"),
    setupForm: document.getElementById("delegate-setup-form"),
    setupError: document.getElementById("setup-error"),
    setupDisplayName: document.getElementById("setup-display-name"),
    setupSpaceName: document.getElementById("setup-space-name"),
    setupSpaceSlug: document.getElementById("setup-space-slug"),
    logoutButton: document.getElementById("admin-logout"),
    documentForm: document.getElementById("document-form"),
    documentFormTitle: document.getElementById("document-form-title"),
    documentSubmitButton: document.getElementById("document-submit-button"),
    cancelDocumentEdit: document.getElementById("cancel-document-edit"),
    fileInput: document.getElementById("doc-file"),
    selectedFile: document.getElementById("selected-file"),
    documentsList: document.getElementById("admin-documents-list"),
    documentsEmpty: document.getElementById("admin-documents-empty"),
    announcementsList: document.getElementById("admin-announcements-list"),
    announcementsEmpty: document.getElementById("admin-announcements-empty"),
    announcementForm: document.getElementById("announcement-form"),
    announcementFormTitle: document.getElementById("announcement-form-title"),
    announcementSubmitButton: document.getElementById(
      "announcement-submit-button",
    ),
    cancelAnnouncementEdit: document.getElementById("cancel-announcement-edit"),
    changePasswordForm: document.getElementById("change-password-form"),
    docCount: document.getElementById("admin-doc-count"),
    subjectCount: document.getElementById("admin-subject-count"),
    announcementCount: document.getElementById("admin-announcement-count"),
  };

  let editingDocumentId = null;
  let editingDocumentFilePath = null;
  let editingAnnouncementId = null;

  if (!store.isConfigured()) {
    elements.gate.hidden = false;
    elements.configWarning.hidden = false;
    elements.loginCard.hidden = true;
    elements.registerCard.hidden = true;
    elements.setupCard.hidden = true;
    elements.app.hidden = true;
    return;
  }

  function subjectsCount() {
    return new Set(state.documents.map((item) => item.subject).filter(Boolean))
      .size;
  }

  function updateStats() {
    elements.docCount.textContent = state.documents.length.toString();
    elements.subjectCount.textContent = subjectsCount().toString();
    elements.announcementCount.textContent =
      state.announcements.length.toString();
  }

  function hideAuthMessages() {
    elements.loginError.hidden = true;
    elements.registerError.hidden = true;
    elements.setupError.hidden = true;
  }

  function showApp() {
    elements.gate.hidden = true;
    elements.app.hidden = false;
  }

  function showLogin() {
    state.delegateProfile = null;
    elements.gate.hidden = false;
    elements.configWarning.hidden = true;
    elements.loginCard.hidden = false;
    elements.registerCard.hidden = false;
    elements.setupCard.hidden = true;
    elements.app.hidden = true;
    hideAuthMessages();
  }

  function showSetup() {
    elements.gate.hidden = false;
    elements.configWarning.hidden = true;
    elements.loginCard.hidden = true;
    elements.registerCard.hidden = true;
    elements.setupCard.hidden = false;
    elements.app.hidden = true;
    hideAuthMessages();
  }

  function resetDocumentForm() {
    editingDocumentId = null;
    editingDocumentFilePath = null;
    elements.documentForm.reset();
    elements.fileInput.required = true;
    elements.selectedFile.textContent = "Aucun fichier sélectionné.";
    elements.documentFormTitle.textContent = "Ajouter un document";
    elements.documentSubmitButton.textContent = "Publier le document";
    elements.cancelDocumentEdit.hidden = true;
  }

  function startEditDocument(item) {
    editingDocumentId = item.id;
    editingDocumentFilePath = item.file_path;

    document.getElementById("doc-title").value = item.title;
    document.getElementById("doc-subject").value = item.subject;
    document.getElementById("doc-teacher").value = item.teacher;
    document.getElementById("doc-category").value = item.category;
    document.getElementById("doc-description").value = item.description || "";
    elements.fileInput.value = "";
    elements.fileInput.required = false;
    elements.selectedFile.textContent = `Fichier actuel : ${item.file_name}. Choisissez un nouveau fichier pour le remplacer, ou laissez ce champ vide pour le conserver.`;

    elements.documentFormTitle.textContent = "Modifier le document";
    elements.documentSubmitButton.textContent = "Mettre à jour le document";
    elements.cancelDocumentEdit.hidden = false;

    elements.documentForm.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function resetAnnouncementForm() {
    editingAnnouncementId = null;
    elements.announcementForm.reset();
    elements.announcementFormTitle.textContent = "Publier une annonce";
    elements.announcementSubmitButton.textContent = "Publier l'annonce";
    elements.cancelAnnouncementEdit.hidden = true;
  }

  function startEditAnnouncement(announcement) {
    editingAnnouncementId = announcement.id;

    document.getElementById("announcement-title").value = announcement.title;
    document.getElementById("announcement-message").value = announcement.message;
    document.getElementById("announcement-date").value = announcement.date;

    elements.announcementFormTitle.textContent = "Modifier l'annonce";
    elements.announcementSubmitButton.textContent = "Mettre à jour l'annonce";
    elements.cancelAnnouncementEdit.hidden = false;

    elements.announcementForm.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function renderDocuments() {
    elements.documentsList.innerHTML = "";
    elements.documentsEmpty.hidden = state.documents.length > 0;

    state.documents.forEach((item) => {
      const article = document.createElement("article");
      article.className = "document-item";
      const extension = store.getExtension(item.file_name);
      article.innerHTML = `
        <div class="document-row">
          <div class="document-icon" data-ext="${extension}">${extension}</div>
          <div class="document-main">
            <div class="document-badges">
              <span class="meta-badge">${item.category}</span>
            </div>
            <h3>${item.title}</h3>
            <p class="document-meta">
              <span>Matière: ${item.subject}</span>
              <span>Professeur: ${item.teacher}</span>
              <span>Ajouté le ${store.formatDate(item.created_at)}</span>
              <span>${store.formatFileSize(item.file_size)}</span>
            </p>
            ${item.description ? `<p class="document-description">${item.description}</p>` : ""}
          </div>
        </div>
        <div class="document-actions">
          <button class="button button-secondary" type="button" data-download="${item.id}">Télécharger</button>
          <button class="button button-secondary" type="button" data-edit-document="${item.id}">Modifier</button>
          <button class="button button-danger" type="button" data-delete-document="${item.id}" data-file-path="${item.file_path}">Supprimer</button>
        </div>
      `;
      elements.documentsList.appendChild(article);
    });

    elements.documentsList
      .querySelectorAll("[data-download]")
      .forEach((button) => {
        button.addEventListener("click", () => {
          const item = state.documents.find(
            (doc) => doc.id === button.dataset.download,
          );
          if (item) {
            store.downloadDocument(item);
          }
        });
      });

    elements.documentsList
      .querySelectorAll("[data-edit-document]")
      .forEach((button) => {
        button.addEventListener("click", () => {
          const item = state.documents.find(
            (doc) => doc.id === button.dataset.editDocument,
          );
          if (item) {
            startEditDocument(item);
          }
        });
      });

    elements.documentsList
      .querySelectorAll("[data-delete-document]")
      .forEach((button) => {
        button.addEventListener("click", async () => {
          const confirmed = window.confirm("Supprimer ce document ?");
          if (!confirmed) {
            return;
          }

          try {
            if (editingDocumentId === button.dataset.deleteDocument) {
              resetDocumentForm();
            }

            await store.deleteDocument(
              button.dataset.deleteDocument,
              button.dataset.filePath,
              state.delegateProfile.id,
            );
            await refresh();
          } catch (error) {
            window.alert(
              "Suppression impossible: " + (error.message || "erreur inconnue"),
            );
          }
        });
      });
  }

  function renderAnnouncements() {
    elements.announcementsList.innerHTML = "";
    elements.announcementsEmpty.hidden = state.announcements.length > 0;

    state.announcements.forEach((announcement) => {
      const article = document.createElement("article");
      article.className = "announcement-item";
      article.innerHTML = `
        <div class="announcement-head">
          <h3>${announcement.title}</h3>
          <span class="announcement-date">${store.formatDate(announcement.date)}</span>
        </div>
        <p>${announcement.message}</p>
        <div class="document-actions">
          <button class="button button-secondary" type="button" data-edit-announcement="${announcement.id}">Modifier</button>
          <button class="button button-danger" type="button" data-delete-announcement="${announcement.id}">Supprimer</button>
        </div>
      `;
      elements.announcementsList.appendChild(article);
    });

    elements.announcementsList
      .querySelectorAll("[data-edit-announcement]")
      .forEach((button) => {
        button.addEventListener("click", () => {
          const announcement = state.announcements.find(
            (item) => item.id === button.dataset.editAnnouncement,
          );
          if (announcement) {
            startEditAnnouncement(announcement);
          }
        });
      });

    elements.announcementsList
      .querySelectorAll("[data-delete-announcement]")
      .forEach((button) => {
        button.addEventListener("click", async () => {
          const confirmed = window.confirm("Supprimer cette annonce ?");
          if (!confirmed) {
            return;
          }

          try {
            if (editingAnnouncementId === button.dataset.deleteAnnouncement) {
              resetAnnouncementForm();
            }

            await store.deleteAnnouncement(
              button.dataset.deleteAnnouncement,
              state.delegateProfile.id,
            );
            await refresh();
          } catch (error) {
            window.alert(
              "Suppression impossible: " + (error.message || "erreur inconnue"),
            );
          }
        });
      });
  }

  async function refresh() {
    if (!state.delegateProfile) {
      return;
    }

    try {
      state.documents = await store.getDocuments({
        delegateId: state.delegateProfile.id,
      });
      state.announcements = await store.getAnnouncements({
        delegateId: state.delegateProfile.id,
      });
    } catch (error) {
      console.error(error);
      return;
    }

    updateStats();
    renderDocuments();
    renderAnnouncements();
  }

  async function handleSession(session) {
    if (!session) {
      showLogin();
      return;
    }

    try {
      const profile = await store.getCurrentDelegateProfile();

      if (!profile) {
        elements.setupDisplayName.value = "";
        elements.setupSpaceName.value = "";
        elements.setupSpaceSlug.value = "";
        delete elements.setupSpaceSlug.dataset.manual;
        showSetup();
        return;
      }

      state.delegateProfile = profile;
      showApp();
      await refresh();
    } catch (error) {
      console.error(error);
      showLogin();
    }
  }

  elements.loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideAuthMessages();

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    try {
      await store.signIn(email, password);
      elements.loginForm.reset();
    } catch (error) {
      elements.loginError.textContent =
        "Connexion refusée. Vérifiez l'identifiant et le mot de passe.";
      elements.loginError.hidden = false;
    }
  });

  elements.registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideAuthMessages();
    elements.registerSuccess.hidden = true;

    const email = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;
    const passwordConfirm = document.getElementById(
      "register-password-confirm",
    ).value;

    if (password.length < 6) {
      elements.registerError.textContent =
        "Le mot de passe doit contenir au moins 6 caractères.";
      elements.registerError.hidden = false;
      return;
    }

    if (password !== passwordConfirm) {
      elements.registerError.textContent =
        "La confirmation du mot de passe ne correspond pas.";
      elements.registerError.hidden = false;
      return;
    }

    try {
      const result = await store.signUpDelegate({ email, password });
      elements.registerForm.reset();
      elements.registerSuccess.hidden = false;

      if (!result.needsEmailConfirmation) {
        await handleSession(result.session);
      }
    } catch (error) {
      elements.registerError.textContent =
        error.message || "Inscription impossible pour le moment.";
      elements.registerError.hidden = false;
    }
  });

  elements.setupSpaceName.addEventListener("input", () => {
    const generated = store.normalizeSlug(elements.setupSpaceName.value);
    if (elements.setupSpaceSlug.dataset.manual !== "true") {
      elements.setupSpaceSlug.value = generated;
    }
  });

  elements.setupSpaceSlug.addEventListener("input", () => {
    elements.setupSpaceSlug.dataset.manual = "true";
  });

  elements.setupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    hideAuthMessages();

    const displayName = elements.setupDisplayName.value.trim();
    const spaceName = elements.setupSpaceName.value.trim();
    const spaceSlug = elements.setupSpaceSlug.value.trim();

    try {
      const profile = await store.createDelegateProfile({
        displayName,
        spaceName,
        spaceSlug,
      });
      state.delegateProfile = profile;
      showApp();
      await refresh();
    } catch (error) {
      elements.setupError.textContent =
        error.message || "Création de l'espace impossible.";
      elements.setupError.hidden = false;
    }
  });

  elements.logoutButton.addEventListener("click", async () => {
    await store.signOut();
  });

  elements.fileInput.addEventListener("change", () => {
    const file = elements.fileInput.files && elements.fileInput.files[0];
    if (file) {
      elements.selectedFile.textContent = `${file.name} — ${store.formatFileSize(file.size)}`;
    } else if (!editingDocumentId) {
      elements.selectedFile.textContent = "Aucun fichier sélectionné.";
    }
  });

  elements.documentForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const file = elements.fileInput.files && elements.fileInput.files[0];
    if (!editingDocumentId && !file) {
      window.alert("Veuillez sélectionner un fichier.");
      return;
    }

    const isEditing = Boolean(editingDocumentId);
    const submitButton = elements.documentSubmitButton;
    submitButton.disabled = true;
    submitButton.textContent = isEditing
      ? "Mise à jour en cours..."
      : "Publication en cours...";

    const payload = {
      delegateId: state.delegateProfile.id,
      title: document.getElementById("doc-title").value.trim(),
      subject: document.getElementById("doc-subject").value.trim(),
      teacher: document.getElementById("doc-teacher").value.trim(),
      category: document.getElementById("doc-category").value,
      description: document.getElementById("doc-description").value.trim(),
      file: file || null,
    };

    try {
      if (isEditing) {
        await store.updateDocument(editingDocumentId, {
          ...payload,
          previousFilePath: file ? editingDocumentFilePath : null,
        });
      } else {
        await store.addDocument(payload);
      }

      resetDocumentForm();
      submitButton.disabled = false;
      await refresh();
    } catch (error) {
      submitButton.disabled = false;
      submitButton.textContent = isEditing
        ? "Mettre à jour le document"
        : "Publier le document";
      window.alert(
        (isEditing ? "Mise à jour impossible: " : "Publication impossible: ") +
          (error.message || "erreur inconnue"),
      );
    }
  });

  elements.cancelDocumentEdit.addEventListener("click", () => {
    resetDocumentForm();
  });

  elements.announcementForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const isEditing = Boolean(editingAnnouncementId);
    const submitButton = elements.announcementSubmitButton;
    submitButton.disabled = true;
    submitButton.textContent = isEditing
      ? "Mise à jour en cours..."
      : "Publication en cours...";

    const payload = {
      delegateId: state.delegateProfile.id,
      title: document.getElementById("announcement-title").value.trim(),
      message: document.getElementById("announcement-message").value.trim(),
      date: document.getElementById("announcement-date").value,
    };

    try {
      if (isEditing) {
        await store.updateAnnouncement(editingAnnouncementId, payload);
      } else {
        await store.addAnnouncement(payload);
      }

      resetAnnouncementForm();
      submitButton.disabled = false;
      await refresh();
    } catch (error) {
      submitButton.disabled = false;
      submitButton.textContent = isEditing
        ? "Mettre à jour l'annonce"
        : "Publier l'annonce";
      window.alert(
        (isEditing ? "Mise à jour impossible: " : "Publication impossible: ") +
          (error.message || "erreur inconnue"),
      );
    }
  });

  elements.cancelAnnouncementEdit.addEventListener("click", () => {
    resetAnnouncementForm();
  });

  elements.changePasswordForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const newPassword = document.getElementById("new-admin-password").value.trim();

    if (newPassword.length < 6) {
      window.alert("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    try {
      await store.updatePassword(newPassword);
      elements.changePasswordForm.reset();
      window.alert("Mot de passe mis à jour.");
    } catch (error) {
      window.alert(
        "Mise à jour impossible: " + (error.message || "erreur inconnue"),
      );
    }
  });

  const session = await store.getSession();
  await handleSession(session);

  store.onAuthStateChange(handleSession);
  store.subscribeToChanges(async (payload) => {
    if (!elements.app.hidden) {
      await refresh();
    }
    if (window.PortailNotifications) {
      window.PortailNotifications.handleRealtimeEvent(payload);
    }
  });
});
