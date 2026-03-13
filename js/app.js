// Frontend logic for Pet Care Super App

const API_BASE =
  window.location.protocol === 'file:' || window.location.port !== '5000'
    ? 'http://localhost:5000/api'
    : '/api';

// Helpers
const byId = (id) => document.getElementById(id);

async function fetchJSON(url, options = {}) {
  let res;
  try {
    res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch (err) {
    const message = `Cannot reach API server at ${API_BASE}. Start the backend (npm start) and ensure MongoDB is running.`;
    throw new Error(message);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const message = data && data.error ? data.error : 'Request failed';
    throw new Error(message);
  }
  return data;
}

async function deleteItem(path, id) {
  await fetchJSON(`${API_BASE}/${path}/${id}`, { method: 'DELETE' });
}

function getQueryParam(key) {
  const params = new URLSearchParams(window.location.search);
  return params.get(key);
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 300);
  }, 2000);
}

function setLoading(button, isLoading) {
  if (!button) return;
  if (isLoading) {
    button.disabled = true;
    button.dataset.original = button.textContent;
    button.textContent = '';
    const spinner = document.createElement('span');
    spinner.className = 'spinner';
    button.appendChild(spinner);
  } else {
    button.disabled = false;
    const original = button.dataset.original || 'Submit';
    button.textContent = original;
  }
}

function showSkeleton(listEl) {
  if (!listEl) return;
  listEl.innerHTML = `
    <div class="card skeleton"></div>
    <div class="card skeleton"></div>
    <div class="card skeleton"></div>
  `;
}

function showEmpty(listEl, title, hint, actionText, actionHref) {
  if (!listEl) return;
  const action = actionText && actionHref
    ? `<div class="actions"><a class="btn primary" href="${actionHref}">${actionText}</a></div>`
    : '';
  listEl.innerHTML = `
    <div class="empty">
      <div class="emoji">🐾</div>
      <strong>${title}</strong>
      <p>${hint}</p>
      ${action}
    </div>
  `;
}

function setEditBadge(formId, isEdit) {
  const form = byId(formId);
  if (!form) return;
  let badge = form.querySelector('.edit-badge');
  if (isEdit) {
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'edit-badge';
      badge.textContent = 'Edit Mode';
      form.prepend(badge);
    }
  } else if (badge) {
    badge.remove();
  }
}

function setCancelButton(formId, onCancel) {
  const form = byId(formId);
  if (!form) return;
  let cancel = form.querySelector('button[data-cancel]');
  if (!cancel) {
    cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn ghost';
    cancel.textContent = 'Cancel Edit';
    cancel.dataset.cancel = 'true';
    form.appendChild(cancel);
  }
  cancel.onclick = onCancel;
}

function removeCancelButton(formId) {
  const form = byId(formId);
  if (!form) return;
  const cancel = form.querySelector('button[data-cancel]');
  if (cancel) cancel.remove();
}

function clearFieldErrors(form) {
  form.querySelectorAll('.input-error').forEach((el) => el.classList.remove('input-error'));
  form.querySelectorAll('.form-note').forEach((el) => el.remove());
}

function showFieldError(input, message) {
  input.classList.add('input-error');
  const note = document.createElement('div');
  note.className = 'form-note';
  note.textContent = message;
  input.insertAdjacentElement('afterend', note);
}

function validateForm(form) {
  clearFieldErrors(form);
  let valid = true;

  form.querySelectorAll('input[required], select[required]').forEach((input) => {
    if (!input.value.trim()) {
      showFieldError(input, 'This field is required');
      valid = false;
    }
  });

  return valid;
}

function placeholderImage(text) {
  return `https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=900&q=60&sig=${encodeURIComponent(text)}`;
}

function normalizeDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toISOString().slice(0, 10);
}

function displayDate(value) {
  const normalized = normalizeDate(value);
  return normalized || 'Not set';
}

function getDateValue(input) {
  if (!input) return '';
  if (input.value) return input.value;
  if (input.valueAsDate) return input.valueAsDate.toISOString().slice(0, 10);
  return '';
}

// PETS
let petEditId = null;

function setPetFormMode(isEdit) {
  const form = byId('petForm');
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  button.textContent = isEdit ? 'Update Pet' : 'Save Pet';
  setEditBadge('petForm', isEdit);
  if (isEdit) {
    setCancelButton('petForm', () => {
      petEditId = null;
      form.reset();
      setPetFormMode(false);
      window.history.replaceState({}, '', window.location.pathname);
    });
  } else {
    removeCancelButton('petForm');
  }
}

async function loadPets() {
  const petList = byId('petList');
  if (!petList) return;
  showSkeleton(petList);

  let pets = [];
  try {
    pets = await fetchJSON(`${API_BASE}/pets`);
  } catch (err) {
    showEmpty(petList, 'Unable to load pets', 'Please check if the server is running.');
    showToast(err.message, 'error');
    return;
  }
  if (!pets.length) {
    showEmpty(petList, 'No pets added yet', 'Start by adding your first pet profile.', 'Add Pet', 'add-pet.html');
    return;
  }

  petList.innerHTML = pets
    .map(
      (p) => `
        <div class="card">
          <h3>${p.name}</h3>
          <div class="tag">${p.type}</div>
          <p>Breed: ${p.breed}</p>
          <p>Age: ${p.age}</p>
          <p>Owner: ${p.ownerName}</p>
          <img class="pet-photo" src="${placeholderImage(p.name)}" alt="${p.name}" />
          <div class="actions">
            <button class="btn ghost" data-edit="pet" data-id="${p._id}">Edit</button>
            <button class="btn danger" data-delete="pet" data-id="${p._id}">Delete</button>
          </div>
        </div>
      `
    )
    .join('');
}

async function setupPetForm() {
  const form = byId('petForm');
  if (!form) return;

  const editId = getQueryParam('edit');
  if (editId) {
    try {
      const pet = await fetchJSON(`${API_BASE}/pets/${editId}`);
      form.name.value = pet.name;
      form.type.value = pet.type;
      form.breed.value = pet.breed;
      form.age.value = pet.age;
      form.ownerName.value = pet.ownerName;
      petEditId = pet._id;
      setPetFormMode(true);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(form)) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    setLoading(submitBtn, true);

    const data = Object.fromEntries(new FormData(form).entries());
    data.age = Number(data.age);

    try {
      if (petEditId) {
        await fetchJSON(`${API_BASE}/pets/${petEditId}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        });
        petEditId = null;
        setPetFormMode(false);
        window.history.replaceState({}, '', window.location.pathname);
        showToast('Pet updated successfully');
      } else {
        await fetchJSON(`${API_BASE}/pets`, {
          method: 'POST',
          body: JSON.stringify(data),
        });
        showToast('Pet added successfully');
      }
      form.reset();
      await loadPets();
      await populatePetSelects();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(submitBtn, false);
    }
  });
}

// VACCINATIONS
let vaccinationEditId = null;

function setVaccinationFormMode(isEdit) {
  const form = byId('vaccinationForm');
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  button.textContent = isEdit ? 'Update Reminder' : 'Add Reminder';
  setEditBadge('vaccinationForm', isEdit);
  if (isEdit) {
    setCancelButton('vaccinationForm', () => {
      vaccinationEditId = null;
      form.reset();
      setVaccinationFormMode(false);
      window.history.replaceState({}, '', window.location.pathname);
    });
  } else {
    removeCancelButton('vaccinationForm');
  }
}

async function loadVaccinations() {
  const list = byId('vaccinationList');
  if (!list) return;
  showSkeleton(list);

  let reminders = [];
  try {
    reminders = await fetchJSON(`${API_BASE}/vaccinations`);
  } catch (err) {
    showEmpty(list, 'Unable to load reminders', 'Please check if the server is running.');
    showToast(err.message, 'error');
    return;
  }
  if (!reminders.length) {
    showEmpty(list, 'No reminders yet', 'Add a vaccination reminder to stay on track.', 'Add Reminder', 'vaccination.html');
    return;
  }

  list.innerHTML = reminders
    .map(
      (r) => `
        <div class="card">
          <h3>${r.vaccineName}</h3>
          <p>Pet: ${r.petName}</p>
          <p>Date: ${displayDate(r.vaccineDate)}</p>
          <div class="actions">
            <button class="btn ghost" data-edit="vaccinations" data-id="${r._id}">Edit</button>
            <button class="btn danger" data-delete="vaccinations" data-id="${r._id}">Delete</button>
          </div>
        </div>
      `
    )
    .join('');
}

async function setupVaccinationForm() {
  const form = byId('vaccinationForm');
  if (!form) return;

  const editId = getQueryParam('edit');
  if (editId && window.location.pathname.includes('vaccination.html')) {
    try {
      const reminder = await fetchJSON(`${API_BASE}/vaccinations/${editId}`);
      vaccinationEditId = reminder._id;
      setVaccinationFormMode(true);

      await populatePetSelects();
      const petSelect = byId('vaccinePet');
      petSelect.value = reminder.petId;
      byId('vaccineName').value = reminder.vaccineName;
      byId('vaccineDate').value = normalizeDate(reminder.vaccineDate);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(form)) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    setLoading(submitBtn, true);

    const petSelect = byId('vaccinePet');
    const petId = petSelect.value;
    const petName = petSelect.options[petSelect.selectedIndex].dataset.name;
    const vaccineDateInput = byId('vaccineDate');
    const vaccineDateValue = getDateValue(vaccineDateInput);

    if (!vaccineDateValue) {
      showFieldError(vaccineDateInput, 'Please select a date');
      showToast('Please select a date', 'error');
      setLoading(submitBtn, false);
      return;
    }

    const data = {
      petId,
      petName,
      vaccineName: byId('vaccineName').value,
      vaccineDate: vaccineDateValue,
    };

    try {
      if (vaccinationEditId) {
        await fetchJSON(`${API_BASE}/vaccinations/${vaccinationEditId}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        });
        vaccinationEditId = null;
        setVaccinationFormMode(false);
        window.history.replaceState({}, '', window.location.pathname);
        showToast('Reminder updated successfully');
      } else {
        await fetchJSON(`${API_BASE}/vaccinations`, {
          method: 'POST',
          body: JSON.stringify(data),
        });
        showToast('Reminder added successfully');
      }
      form.reset();
      await loadVaccinations();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(submitBtn, false);
    }
  });
}

// DEWORMING
let dewormingEditId = null;

function setDewormingFormMode(isEdit) {
  const form = byId('dewormingForm');
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  button.textContent = isEdit ? 'Update Deworming' : 'Add Deworming';
  setEditBadge('dewormingForm', isEdit);
  if (isEdit) {
    setCancelButton('dewormingForm', () => {
      dewormingEditId = null;
      form.reset();
      setDewormingFormMode(false);
      window.history.replaceState({}, '', window.location.pathname);
    });
  } else {
    removeCancelButton('dewormingForm');
  }
}

async function loadDewormings() {
  const list = byId('dewormingList');
  if (!list) return;
  showSkeleton(list);

  let reminders = [];
  try {
    reminders = await fetchJSON(`${API_BASE}/dewormings`);
  } catch (err) {
    showEmpty(list, 'Unable to load deworming', 'Please check if the server is running.');
    showToast(err.message, 'error');
    return;
  }
  if (!reminders.length) {
    showEmpty(list, 'No deworming yet', 'Add a deworming reminder.', 'Add Deworming', 'vaccination.html');
    return;
  }

  list.innerHTML = reminders
    .map(
      (r) => `
        <div class="card">
          <h3>${r.dewormingName}</h3>
          <p>Pet: ${r.petName}</p>
          <p>Date: ${r.dewormingDate}</p>
          <div class="actions">
            <button class="btn ghost" data-edit="dewormings" data-id="${r._id}">Edit</button>
            <button class="btn danger" data-delete="dewormings" data-id="${r._id}">Delete</button>
          </div>
        </div>
      `
    )
    .join('');
}

async function setupDewormingForm() {
  const form = byId('dewormingForm');
  if (!form) return;

  const editId = getQueryParam('editD');
  if (editId && window.location.pathname.includes('vaccination.html')) {
    try {
      const reminder = await fetchJSON(`${API_BASE}/dewormings/${editId}`);
      dewormingEditId = reminder._id;
      setDewormingFormMode(true);
      await populatePetSelects();
      byId('dewormingPet').value = reminder.petId;
      byId('dewormingName').value = reminder.dewormingName;
      byId('dewormingDate').value = reminder.dewormingDate;
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(form)) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    setLoading(submitBtn, true);

    const petSelect = byId('dewormingPet');
    const petId = petSelect.value;
    const petName = petSelect.options[petSelect.selectedIndex].dataset.name;

    const data = {
      petId,
      petName,
      dewormingName: byId('dewormingName').value,
      dewormingDate: byId('dewormingDate').value,
    };

    try {
      if (dewormingEditId) {
        await fetchJSON(`${API_BASE}/dewormings/${dewormingEditId}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        });
        dewormingEditId = null;
        setDewormingFormMode(false);
        window.history.replaceState({}, '', window.location.pathname);
        showToast('Deworming updated');
      } else {
        await fetchJSON(`${API_BASE}/dewormings`, {
          method: 'POST',
          body: JSON.stringify(data),
        });
        showToast('Deworming added');
      }
      form.reset();
      await loadDewormings();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(submitBtn, false);
    }
  });
}

// APPOINTMENTS
let appointmentEditId = null;

function setAppointmentFormMode(isEdit) {
  const form = byId('appointmentForm');
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  button.textContent = isEdit ? 'Update Appointment' : 'Book Appointment';
  setEditBadge('appointmentForm', isEdit);
  if (isEdit) {
    setCancelButton('appointmentForm', () => {
      appointmentEditId = null;
      form.reset();
      setAppointmentFormMode(false);
      window.history.replaceState({}, '', window.location.pathname);
    });
  } else {
    removeCancelButton('appointmentForm');
  }
}

async function loadAppointments() {
  const list = byId('appointmentList');
  if (!list) return;
  showSkeleton(list);

  let appointments = [];
  try {
    appointments = await fetchJSON(`${API_BASE}/appointments`);
  } catch (err) {
    showEmpty(list, 'Unable to load appointments', 'Please check if the server is running.');
    showToast(err.message, 'error');
    return;
  }
  if (!appointments.length) {
    showEmpty(list, 'No appointments yet', 'Book a vet appointment to see it here.', 'Book Appointment', 'appointment.html');
    return;
  }

  list.innerHTML = appointments
    .map(
      (a) => `
        <div class="card">
          <h3>${a.petName}</h3>
          <p>Doctor: ${a.doctorName}</p>
          <p>Date: ${a.appointmentDate}</p>
          <p>Time: ${a.appointmentTime}</p>
          <div class="actions">
            <button class="btn ghost" data-edit="appointments" data-id="${a._id}">Edit</button>
            <button class="btn danger" data-delete="appointments" data-id="${a._id}">Delete</button>
          </div>
        </div>
      `
    )
    .join('');
}

async function setupAppointmentForm() {
  const form = byId('appointmentForm');
  if (!form) return;

  const editId = getQueryParam('edit');
  if (editId && window.location.pathname.includes('appointment.html')) {
    try {
      const appointment = await fetchJSON(`${API_BASE}/appointments/${editId}`);
      appointmentEditId = appointment._id;
      setAppointmentFormMode(true);

      await populatePetSelects();
      const petSelect = byId('appointmentPet');
      petSelect.value = appointment.petId;
      byId('doctorName').value = appointment.doctorName;
      byId('appointmentDate').value = appointment.appointmentDate;
      byId('appointmentTime').value = appointment.appointmentTime;
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(form)) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    setLoading(submitBtn, true);

    const petSelect = byId('appointmentPet');
    const petId = petSelect.value;
    const petName = petSelect.options[petSelect.selectedIndex].dataset.name;

    const data = {
      petId,
      petName,
      doctorName: byId('doctorName').value,
      appointmentDate: byId('appointmentDate').value,
      appointmentTime: byId('appointmentTime').value,
    };

    try {
      if (appointmentEditId) {
        await fetchJSON(`${API_BASE}/appointments/${appointmentEditId}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        });
        appointmentEditId = null;
        setAppointmentFormMode(false);
        window.history.replaceState({}, '', window.location.pathname);
        showToast('Appointment updated successfully');
      } else {
        await fetchJSON(`${API_BASE}/appointments`, {
          method: 'POST',
          body: JSON.stringify(data),
        });
        showToast('Appointment booked successfully');
      }
      form.reset();
      await loadAppointments();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(submitBtn, false);
    }
  });
}

// MEDICATION
let medicationEditId = null;

function setMedicationFormMode(isEdit) {
  const form = byId('medicationForm');
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  button.textContent = isEdit ? 'Update Reminder' : 'Add Reminder';
  setEditBadge('medicationForm', isEdit);
  if (isEdit) {
    setCancelButton('medicationForm', () => {
      medicationEditId = null;
      form.reset();
      setMedicationFormMode(false);
      window.history.replaceState({}, '', window.location.pathname);
    });
  } else {
    removeCancelButton('medicationForm');
  }
}

async function loadMedications() {
  const list = byId('medicationList');
  if (!list) return;
  showSkeleton(list);

  let reminders = [];
  try {
    reminders = await fetchJSON(`${API_BASE}/medications`);
  } catch (err) {
    showEmpty(list, 'Unable to load medication', 'Please check if the server is running.');
    showToast(err.message, 'error');
    return;
  }
  if (!reminders.length) {
    showEmpty(list, 'No medication yet', 'Add a medication reminder.', 'Add Reminder', 'medication.html');
    return;
  }

  list.innerHTML = reminders
    .map(
      (r) => `
        <div class="card">
          <h3>${r.medicineName}</h3>
          <p>Pet: ${r.petName}</p>
          <p>Dosage: ${r.dosage}</p>
          <p>Date: ${r.scheduleDate}</p>
          <p>Time: ${r.scheduleTime}</p>
          <div class="actions">
            <button class="btn ghost" data-edit="medications" data-id="${r._id}">Edit</button>
            <button class="btn danger" data-delete="medications" data-id="${r._id}">Delete</button>
          </div>
        </div>
      `
    )
    .join('');
}

async function setupMedicationForm() {
  const form = byId('medicationForm');
  if (!form) return;

  const editId = getQueryParam('editM');
  if (editId && window.location.pathname.includes('medication.html')) {
    try {
      const reminder = await fetchJSON(`${API_BASE}/medications/${editId}`);
      medicationEditId = reminder._id;
      setMedicationFormMode(true);
      await populatePetSelects();
      byId('medicationPet').value = reminder.petId;
      byId('medicineName').value = reminder.medicineName;
      byId('medicineDose').value = reminder.dosage;
      byId('medicineDate').value = reminder.scheduleDate;
      byId('medicineTime').value = reminder.scheduleTime;
      byId('medicineNotes').value = reminder.notes || '';
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(form)) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    setLoading(submitBtn, true);

    const petSelect = byId('medicationPet');
    const petId = petSelect.value;
    const petName = petSelect.options[petSelect.selectedIndex].dataset.name;

    const data = {
      petId,
      petName,
      medicineName: byId('medicineName').value,
      dosage: byId('medicineDose').value,
      scheduleDate: byId('medicineDate').value,
      scheduleTime: byId('medicineTime').value,
      notes: byId('medicineNotes').value,
    };

    try {
      if (medicationEditId) {
        await fetchJSON(`${API_BASE}/medications/${medicationEditId}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        });
        medicationEditId = null;
        setMedicationFormMode(false);
        window.history.replaceState({}, '', window.location.pathname);
        showToast('Medication updated');
      } else {
        await fetchJSON(`${API_BASE}/medications`, {
          method: 'POST',
          body: JSON.stringify(data),
        });
        showToast('Medication added');
      }
      form.reset();
      await loadMedications();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(submitBtn, false);
    }
  });
}

// FEEDING
let feedingEditId = null;

function setFeedingFormMode(isEdit) {
  const form = byId('feedingForm');
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  button.textContent = isEdit ? 'Update Feeding' : 'Save Feeding';
  setEditBadge('feedingForm', isEdit);
  if (isEdit) {
    setCancelButton('feedingForm', () => {
      feedingEditId = null;
      form.reset();
      setFeedingFormMode(false);
      window.history.replaceState({}, '', window.location.pathname);
    });
  } else {
    removeCancelButton('feedingForm');
  }
}

async function loadFeedings() {
  const list = byId('feedingList');
  if (!list) return;
  showSkeleton(list);

  let feedings = [];
  try {
    feedings = await fetchJSON(`${API_BASE}/feedings`);
  } catch (err) {
    showEmpty(list, 'Unable to load feeding', 'Please check if the server is running.');
    showToast(err.message, 'error');
    return;
  }
  if (!feedings.length) {
    showEmpty(list, 'No feeding schedule', 'Add a feeding reminder.', 'Add Feeding', 'feeding.html');
    return;
  }

  list.innerHTML = feedings
    .map(
      (f) => `
        <div class="card">
          <h3>${f.petName}</h3>
          <p>Meal: ${f.mealType}</p>
          <p>Time: ${f.feedingTime}</p>
          <p>Food Dispenser: ${f.autoDispenserOn ? 'ON' : 'OFF'}</p>
          <p>Water Dispenser: ${f.waterDispenserOn ? 'ON' : 'OFF'}</p>
          <div class="actions">
            <button class="btn ghost" data-edit="feedings" data-id="${f._id}">Edit</button>
            <button class="btn danger" data-delete="feedings" data-id="${f._id}">Delete</button>
          </div>
        </div>
      `
    )
    .join('');
}

async function setupFeedingForm() {
  const form = byId('feedingForm');
  if (!form) return;

  const editId = getQueryParam('editF');
  if (editId && window.location.pathname.includes('feeding.html')) {
    try {
      const feeding = await fetchJSON(`${API_BASE}/feedings/${editId}`);
      feedingEditId = feeding._id;
      setFeedingFormMode(true);
      await populatePetSelects();
      byId('feedingPet').value = feeding.petId;
      byId('mealType').value = feeding.mealType;
      byId('feedingTime').value = feeding.feedingTime;
      byId('foodDispenser').value = String(feeding.autoDispenserOn);
      byId('waterDispenser').value = String(feeding.waterDispenserOn);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(form)) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    setLoading(submitBtn, true);

    const petSelect = byId('feedingPet');
    const petId = petSelect.value;
    const petName = petSelect.options[petSelect.selectedIndex].dataset.name;

    const data = {
      petId,
      petName,
      mealType: byId('mealType').value,
      feedingTime: byId('feedingTime').value,
      autoDispenserOn: byId('foodDispenser').value === 'true',
      waterDispenserOn: byId('waterDispenser').value === 'true',
    };

    try {
      if (feedingEditId) {
        await fetchJSON(`${API_BASE}/feedings/${feedingEditId}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        });
        feedingEditId = null;
        setFeedingFormMode(false);
        window.history.replaceState({}, '', window.location.pathname);
        showToast('Feeding updated');
      } else {
        await fetchJSON(`${API_BASE}/feedings`, {
          method: 'POST',
          body: JSON.stringify(data),
        });
        showToast('Feeding added');
      }
      form.reset();
      await loadFeedings();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(submitBtn, false);
    }
  });
}

// TRACKING
let trackingEditId = null;

function setTrackingFormMode(isEdit) {
  const form = byId('trackingForm');
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  button.textContent = isEdit ? 'Update Status' : 'Save Status';
  setEditBadge('trackingForm', isEdit);
  if (isEdit) {
    setCancelButton('trackingForm', () => {
      trackingEditId = null;
      form.reset();
      setTrackingFormMode(false);
      window.history.replaceState({}, '', window.location.pathname);
    });
  } else {
    removeCancelButton('trackingForm');
  }
}

async function loadTrackings() {
  const list = byId('trackingList');
  if (!list) return;
  showSkeleton(list);

  let trackings = [];
  try {
    trackings = await fetchJSON(`${API_BASE}/trackings`);
  } catch (err) {
    showEmpty(list, 'Unable to load tracking', 'Please check if the server is running.');
    showToast(err.message, 'error');
    return;
  }
  if (!trackings.length) {
    showEmpty(list, 'No tracking updates', 'Add a tracking status.', 'Add Status', 'tracking.html');
    return;
  }

  list.innerHTML = trackings
    .map(
      (t) => `
        <div class="card">
          <h3>${t.petName}</h3>
          <p>Status: ${t.status}</p>
          <p>Last Seen: ${t.lastSeenLocation}</p>
          <p>Date: ${t.lastSeenDate}</p>
          <p>Contact: ${t.contactNumber}</p>
          <div class="actions">
            <button class="btn ghost" data-edit="trackings" data-id="${t._id}">Edit</button>
            <button class="btn danger" data-delete="trackings" data-id="${t._id}">Delete</button>
          </div>
        </div>
      `
    )
    .join('');
}

async function setupTrackingForm() {
  const form = byId('trackingForm');
  if (!form) return;

  const editId = getQueryParam('editT');
  if (editId && window.location.pathname.includes('tracking.html')) {
    try {
      const tracking = await fetchJSON(`${API_BASE}/trackings/${editId}`);
      trackingEditId = tracking._id;
      setTrackingFormMode(true);
      await populatePetSelects();
      byId('trackingPet').value = tracking.petId;
      byId('trackingStatus').value = tracking.status;
      byId('trackingLocation').value = tracking.lastSeenLocation;
      byId('trackingDate').value = tracking.lastSeenDate;
      byId('trackingContact').value = tracking.contactNumber;
      byId('trackingNotes').value = tracking.notes || '';
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(form)) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    setLoading(submitBtn, true);

    const petSelect = byId('trackingPet');
    const petId = petSelect.value;
    const petName = petSelect.options[petSelect.selectedIndex].dataset.name;

    const data = {
      petId,
      petName,
      status: byId('trackingStatus').value,
      lastSeenLocation: byId('trackingLocation').value,
      lastSeenDate: byId('trackingDate').value,
      contactNumber: byId('trackingContact').value,
      notes: byId('trackingNotes').value,
    };

    try {
      if (trackingEditId) {
        await fetchJSON(`${API_BASE}/trackings/${trackingEditId}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        });
        trackingEditId = null;
        setTrackingFormMode(false);
        window.history.replaceState({}, '', window.location.pathname);
        showToast('Tracking updated');
      } else {
        await fetchJSON(`${API_BASE}/trackings`, {
          method: 'POST',
          body: JSON.stringify(data),
        });
        showToast('Tracking added');
      }
      form.reset();
      await loadTrackings();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(submitBtn, false);
    }
  });
}

// ADOPTIONS
let adoptionEditId = null;

function setAdoptionFormMode(isEdit) {
  const form = byId('adoptionForm');
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  button.textContent = isEdit ? 'Update Listing' : 'Submit Listing';
  setEditBadge('adoptionForm', isEdit);
  if (isEdit) {
    setCancelButton('adoptionForm', () => {
      adoptionEditId = null;
      form.reset();
      setAdoptionFormMode(false);
      window.history.replaceState({}, '', window.location.pathname);
    });
  } else {
    removeCancelButton('adoptionForm');
  }
}

async function loadAdoptions() {
  const list = byId('adoptionList');
  if (!list) return;
  showSkeleton(list);

  let listings = [];
  try {
    listings = await fetchJSON(`${API_BASE}/adoptions`);
  } catch (err) {
    showEmpty(list, 'Unable to load listings', 'Please check if the server is running.');
    showToast(err.message, 'error');
    return;
  }
  if (!listings.length) {
    showEmpty(list, 'No adoption listings yet', 'Submit a pet to help them find a home.', 'Submit Listing', 'adoption.html');
    return;
  }

  list.innerHTML = listings
    .map(
      (l) => `
        <div class="card">
          <h3>${l.name}</h3>
          <p>Breed: ${l.breed}</p>
          <p>Location: ${l.location}</p>
          <p>Contact: ${l.contactNumber}</p>
          ${
            l.imageUrl
              ? `<img class="pet-photo" src="${l.imageUrl}" alt="${l.name}" />`
              : `<div class="pet-photo placeholder">No image</div>`
          }
          <div class="actions">
            <button class="btn ghost" data-edit="adoptions" data-id="${l._id}">Edit</button>
            <button class="btn danger" data-delete="adoptions" data-id="${l._id}">Delete</button>
          </div>
        </div>
      `
    )
    .join('');
}

async function setupAdoptionForm() {
  const form = byId('adoptionForm');
  if (!form) return;

  const editId = getQueryParam('edit');
  if (editId && window.location.pathname.includes('adoption.html')) {
    try {
      const listing = await fetchJSON(`${API_BASE}/adoptions/${editId}`);
      adoptionEditId = listing._id;
      setAdoptionFormMode(true);

      byId('adoptionName').value = listing.name;
      byId('adoptionBreed').value = listing.breed;
      byId('adoptionLocation').value = listing.location;
      byId('adoptionContact').value = listing.contactNumber;
      byId('adoptionImage').value = listing.imageUrl || '';
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateForm(form)) {
      showToast('Please fill all required fields', 'error');
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    setLoading(submitBtn, true);

    const data = {
      name: byId('adoptionName').value,
      breed: byId('adoptionBreed').value,
      location: byId('adoptionLocation').value,
      contactNumber: byId('adoptionContact').value,
      imageUrl: byId('adoptionImage').value,
    };

    try {
      if (adoptionEditId) {
        await fetchJSON(`${API_BASE}/adoptions/${adoptionEditId}`, {
          method: 'PUT',
          body: JSON.stringify(data),
        });
        adoptionEditId = null;
        setAdoptionFormMode(false);
        window.history.replaceState({}, '', window.location.pathname);
        showToast('Listing updated successfully');
      } else {
        await fetchJSON(`${API_BASE}/adoptions`, {
          method: 'POST',
          body: JSON.stringify(data),
        });
        showToast('Listing submitted successfully');
      }
      form.reset();
      await loadAdoptions();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(submitBtn, false);
    }
  });
}

// Populate pet selects for vaccination and appointment pages
async function populatePetSelects() {
  const vaccineSelect = byId('vaccinePet');
  const appointmentSelect = byId('appointmentPet');
  const dewormingSelect = byId('dewormingPet');
  const medicationSelect = byId('medicationPet');
  const feedingSelect = byId('feedingPet');
  const trackingSelect = byId('trackingPet');

  if (!vaccineSelect && !appointmentSelect && !dewormingSelect && !medicationSelect && !feedingSelect && !trackingSelect) return;

  let pets = [];
  try {
    pets = await fetchJSON(`${API_BASE}/pets`);
  } catch (err) {
    showToast(err.message, 'error');
    if (vaccineSelect) vaccineSelect.innerHTML = '<option value="">No pets</option>';
    if (appointmentSelect) appointmentSelect.innerHTML = '<option value="">No pets</option>';
    return;
  }

  if (!pets.length) {
    const empty = '<option value="">No pets</option>';
    if (vaccineSelect) vaccineSelect.innerHTML = empty;
    if (appointmentSelect) appointmentSelect.innerHTML = empty;
    if (dewormingSelect) dewormingSelect.innerHTML = empty;
    if (medicationSelect) medicationSelect.innerHTML = empty;
    if (feedingSelect) feedingSelect.innerHTML = empty;
    if (trackingSelect) trackingSelect.innerHTML = empty;
    return;
  }

  const options = pets
    .map((p) => `<option value="${p._id}" data-name="${p.name}">${p.name}</option>`)
    .join('');

  if (vaccineSelect) vaccineSelect.innerHTML = options;
  if (appointmentSelect) appointmentSelect.innerHTML = options;
  if (dewormingSelect) dewormingSelect.innerHTML = options;
  if (medicationSelect) medicationSelect.innerHTML = options;
  if (feedingSelect) feedingSelect.innerHTML = options;
  if (trackingSelect) trackingSelect.innerHTML = options;
}

// Delete + edit handlers (event delegation)
function setupActionHandlers() {
  document.addEventListener('click', async (e) => {
    const deleteBtn = e.target.closest('button[data-delete]');
    if (deleteBtn) {
      const ok = window.confirm('Are you sure you want to delete this item?');
      if (!ok) return;

      const type = deleteBtn.dataset.delete;
      const id = deleteBtn.dataset.id;

      await deleteItem(type === 'pet' ? 'pets' : type, id);

      if (type === 'pet') {
        await loadPets();
        await populatePetSelects();
      } else if (type === 'vaccinations') {
        await loadVaccinations();
      } else if (type === 'dewormings') {
        await loadDewormings();
      } else if (type === 'medications') {
        await loadMedications();
      } else if (type === 'feedings') {
        await loadFeedings();
      } else if (type === 'trackings') {
        await loadTrackings();
      } else if (type === 'appointments') {
        await loadAppointments();
      } else if (type === 'adoptions') {
        await loadAdoptions();
      }
      showToast('Item deleted');
      return;
    }

    const editBtn = e.target.closest('button[data-edit]');
    if (editBtn) {
      const type = editBtn.dataset.edit;
      const id = editBtn.dataset.id;

      if (type === 'pet') {
        const form = byId('petForm');
        if (!form) {
          window.location.href = `add-pet.html?edit=${id}`;
          return;
        }
        try {
          const pet = await fetchJSON(`${API_BASE}/pets/${id}`);
          form.name.value = pet.name;
          form.type.value = pet.type;
          form.breed.value = pet.breed;
          form.age.value = pet.age;
          form.ownerName.value = pet.ownerName;
          petEditId = pet._id;
          setPetFormMode(true);
        } catch (err) {
          showToast(err.message, 'error');
          return;
        }
      }

      if (type === 'vaccinations') {
        const form = byId('vaccinationForm');
        if (!form) {
          window.location.href = `vaccination.html?edit=${id}`;
          return;
        }
        try {
          const reminder = await fetchJSON(`${API_BASE}/vaccinations/${id}`);
          vaccinationEditId = reminder._id;
          setVaccinationFormMode(true);
          await populatePetSelects();
          byId('vaccinePet').value = reminder.petId;
          byId('vaccineName').value = reminder.vaccineName;
          byId('vaccineDate').value = reminder.vaccineDate;
        } catch (err) {
          showToast(err.message, 'error');
          return;
        }
      }

      if (type === 'appointments') {
        const form = byId('appointmentForm');
        if (!form) {
          window.location.href = `appointment.html?edit=${id}`;
          return;
        }
        try {
          const appointment = await fetchJSON(`${API_BASE}/appointments/${id}`);
          appointmentEditId = appointment._id;
          setAppointmentFormMode(true);
          await populatePetSelects();
          byId('appointmentPet').value = appointment.petId;
          byId('doctorName').value = appointment.doctorName;
          byId('appointmentDate').value = appointment.appointmentDate;
          byId('appointmentTime').value = appointment.appointmentTime;
        } catch (err) {
          showToast(err.message, 'error');
          return;
        }
      }

      if (type === 'adoptions') {
        const form = byId('adoptionForm');
        if (!form) {
          window.location.href = `adoption.html?edit=${id}`;
          return;
        }
        try {
          const listing = await fetchJSON(`${API_BASE}/adoptions/${id}`);
          adoptionEditId = listing._id;
          setAdoptionFormMode(true);
          byId('adoptionName').value = listing.name;
          byId('adoptionBreed').value = listing.breed;
          byId('adoptionLocation').value = listing.location;
          byId('adoptionContact').value = listing.contactNumber;
          byId('adoptionImage').value = listing.imageUrl || '';
        } catch (err) {
          showToast(err.message, 'error');
          return;
        }
      }

      if (type === 'dewormings') {
        const form = byId('dewormingForm');
        if (!form) {
          window.location.href = `vaccination.html?editD=${id}`;
          return;
        }
        try {
          const reminder = await fetchJSON(`${API_BASE}/dewormings/${id}`);
          dewormingEditId = reminder._id;
          setDewormingFormMode(true);
          await populatePetSelects();
          byId('dewormingPet').value = reminder.petId;
          byId('dewormingName').value = reminder.dewormingName;
          byId('dewormingDate').value = reminder.dewormingDate;
        } catch (err) {
          showToast(err.message, 'error');
          return;
        }
      }

      if (type === 'medications') {
        const form = byId('medicationForm');
        if (!form) {
          window.location.href = `medication.html?editM=${id}`;
          return;
        }
        try {
          const reminder = await fetchJSON(`${API_BASE}/medications/${id}`);
          medicationEditId = reminder._id;
          setMedicationFormMode(true);
          await populatePetSelects();
          byId('medicationPet').value = reminder.petId;
          byId('medicineName').value = reminder.medicineName;
          byId('medicineDose').value = reminder.dosage;
          byId('medicineDate').value = reminder.scheduleDate;
          byId('medicineTime').value = reminder.scheduleTime;
          byId('medicineNotes').value = reminder.notes || '';
        } catch (err) {
          showToast(err.message, 'error');
          return;
        }
      }

      if (type === 'feedings') {
        const form = byId('feedingForm');
        if (!form) {
          window.location.href = `feeding.html?editF=${id}`;
          return;
        }
        try {
          const feeding = await fetchJSON(`${API_BASE}/feedings/${id}`);
          feedingEditId = feeding._id;
          setFeedingFormMode(true);
          await populatePetSelects();
          byId('feedingPet').value = feeding.petId;
          byId('mealType').value = feeding.mealType;
          byId('feedingTime').value = feeding.feedingTime;
          byId('foodDispenser').value = String(feeding.autoDispenserOn);
          byId('waterDispenser').value = String(feeding.waterDispenserOn);
        } catch (err) {
          showToast(err.message, 'error');
          return;
        }
      }

      if (type === 'trackings') {
        const form = byId('trackingForm');
        if (!form) {
          window.location.href = `tracking.html?editT=${id}`;
          return;
        }
        try {
          const tracking = await fetchJSON(`${API_BASE}/trackings/${id}`);
          trackingEditId = tracking._id;
          setTrackingFormMode(true);
          await populatePetSelects();
          byId('trackingPet').value = tracking.petId;
          byId('trackingStatus').value = tracking.status;
          byId('trackingLocation').value = tracking.lastSeenLocation;
          byId('trackingDate').value = tracking.lastSeenDate;
          byId('trackingContact').value = tracking.contactNumber;
          byId('trackingNotes').value = tracking.notes || '';
        } catch (err) {
          showToast(err.message, 'error');
          return;
        }
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

// Page boot
(async function init() {
  // AI assistant form
  const aiForm = byId('aiForm');
  if (aiForm) {
    document.querySelectorAll('[data-ai-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prompt = btn.getAttribute('data-ai-prompt');
        const input = byId('aiInput');
        if (input) {
          input.value = prompt;
          input.focus();
        }
      });
    });

    const petTypeSelect = byId('aiPetType');
    const promptList = byId('aiPromptList');
    if (petTypeSelect && promptList) {
      const filterPrompts = () => {
        const type = petTypeSelect.value;
        promptList.querySelectorAll('.card').forEach((card) => {
          const cardType = card.getAttribute('data-pettype');
          const show = type === 'all' || !cardType || cardType === type;
          card.style.display = show ? '' : 'none';
        });
      };
      petTypeSelect.addEventListener('change', filterPrompts);
      filterPrompts();
    }

    aiForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!validateForm(aiForm)) {
        showToast('Please enter a question', 'error');
        return;
      }
      const output = byId('aiOutput');
      const submitBtn = aiForm.querySelector('button[type=\"submit\"]');
      setLoading(submitBtn, true);
      if (output) output.textContent = 'Thinking...';
      try {
        const message = byId('aiInput').value;
        const data = await fetchJSON(`${API_BASE}/ai/assistant`, {
          method: 'POST',
          body: JSON.stringify({ message }),
        });
        if (output) output.textContent = data.reply || 'No response.';
        showToast('AI response ready');
      } catch (err) {
        if (output) output.textContent = 'Error getting AI response.';
        showToast(err.message, 'error');
      } finally {
        setLoading(submitBtn, false);
      }
    });
  }

  // Rotate sidebar spotlight image
  const spotlightImg = document.querySelector('.spotlight img');
  const spotlightText = document.querySelector('.spotlight-text');
  if (spotlightImg) {
    const page = document.body.dataset.page || 'home';
    const spotlightSets = {
      home: [
        { src: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Bruno the Labrador' },
        { src: 'https://images.unsplash.com/photo-1518717758536-85ae29035b6d?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Snowy' },
        { src: 'https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Max' },
      ],
      pets: [
        { src: 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Luna the Cat' },
        { src: 'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Buddy' },
        { src: 'https://images.unsplash.com/photo-1518717758536-85ae29035b6d?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Snowy' },
      ],
      'view-pets': [
        { src: 'https://images.unsplash.com/photo-1518717758536-85ae29035b6d?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Snowy' },
        { src: 'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Buddy' },
      ],
      vaccinations: [
        { src: 'https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Coco' },
        { src: 'https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Max' },
      ],
      appointments: [
        { src: 'https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Max' },
        { src: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Bruno' },
      ],
      adoptions: [
        { src: 'https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Adopt a friend' },
        { src: 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Luna' },
      ],
      medication: [
        { src: 'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Luna' },
      ],
      feeding: [
        { src: 'https://images.unsplash.com/photo-1517423440428-a5a00ad493e8?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Max' },
      ],
      tracking: [
        { src: 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=600&q=60', text: 'Spotlight: Bruno' },
      ],
    };
    const spotlights = spotlightSets[page] || spotlightSets.home;
    let idx = 0;
    let timer = setInterval(() => {
      idx = (idx + 1) % spotlights.length;
      spotlightImg.style.opacity = '0';
      setTimeout(() => {
        spotlightImg.src = spotlights[idx].src;
        if (spotlightText) spotlightText.textContent = spotlights[idx].text;
        spotlightImg.style.opacity = '1';
      }, 300);
    }, 4000);

    const spotlightBox = document.querySelector('.spotlight');
    if (spotlightBox) {
      spotlightBox.addEventListener('mouseenter', () => {
        if (timer) clearInterval(timer);
      });
      spotlightBox.addEventListener('mouseleave', () => {
        timer = setInterval(() => {
          idx = (idx + 1) % spotlights.length;
          spotlightImg.style.opacity = '0';
          setTimeout(() => {
            spotlightImg.src = spotlights[idx].src;
            if (spotlightText) spotlightText.textContent = spotlights[idx].text;
            spotlightImg.style.opacity = '1';
          }, 300);
        }, 4000);
      });
    }
  }

  // 3D tilt effect for hero + cards
  const tiltTargets = [
    ...document.querySelectorAll('.hero-media'),
    ...document.querySelectorAll('.card'),
  ];
  tiltTargets.forEach((el) => {
    el.addEventListener('mousemove', (e) => {
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const rx = ((y / rect.height) - 0.5) * -8;
      const ry = ((x / rect.width) - 0.5) * 8;
      el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(0)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = '';
    });
  });

  await loadPets();
  await populatePetSelects();
  await loadVaccinations();
  await loadDewormings();
  await loadMedications();
  await loadFeedings();
  await loadTrackings();
  await loadAppointments();
  await loadAdoptions();

  await setupPetForm();
  await setupVaccinationForm();
  await setupDewormingForm();
  await setupMedicationForm();
  await setupFeedingForm();
  await setupTrackingForm();
  await setupAppointmentForm();
  await setupAdoptionForm();
  setupActionHandlers();
})();
