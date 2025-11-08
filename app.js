// Main application controller

class Application {
    constructor() {
        this.initialized = false;
    }

    // Initialize application
    async init() {
        if (this.initialized) return;

        try {
            // Initialize storage
            await storage.init();

            // Initialize database
            await db.init();

            // Setup UI
            this.setupEventListeners();
            this.updateTableList();
            this.updateSyncStatus();

            // Subscribe to data changes
            db.subscribe(() => {
                this.updateTableList();
                views.render();
            });

            this.initialized = true;

            // Load first table if exists
            const tables = db.getTables();
            if (tables.length > 0) {
                this.selectTable(tables[0].id);
            }
        } catch (error) {
            console.error('Failed to initialize application:', error);
            alert('Failed to initialize application. Check console for details.');
        }
    }

    // Setup event listeners
    setupEventListeners() {
        // Table selection
        document.getElementById('tableSelect').addEventListener('change', (e) => {
            if (e.target.value) {
                this.selectTable(e.target.value);
            }
        });

        // New table button
        document.getElementById('newTableBtn').addEventListener('click', () => {
            this.showTableModal();
        });

        document.getElementById('createFirstTable').addEventListener('click', () => {
            this.showTableModal();
        });

        // View switcher
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                views.setView(btn.dataset.view);
            });
        });

        // Search
        document.getElementById('searchInput').addEventListener('input', (e) => {
            views.setFilter(e.target.value);
        });

        // Actions
        document.getElementById('newRecordBtn').addEventListener('click', () => {
            this.showRecordModal();
        });

        document.getElementById('manageFieldsBtn').addEventListener('click', () => {
            this.showFieldsModal();
        });

        document.getElementById('exportBtn').addEventListener('click', () => {
            storage.exportData();
        });

        document.getElementById('importBtn').addEventListener('click', () => {
            document.getElementById('importFileInput').click();
        });

        document.getElementById('importFileInput').addEventListener('change', async (e) => {
            if (e.target.files.length > 0) {
                const success = await storage.importData(e.target.files[0]);
                if (success) {
                    await db.init();
                    this.updateTableList();
                    alert('Data imported successfully!');
                } else {
                    alert('Failed to import data. Please check the file format.');
                }
                e.target.value = '';
            }
        });

        // Sync button
        document.getElementById('syncBtn').addEventListener('click', async () => {
            await this.syncData();
        });

        // Modal close buttons
        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', () => {
                this.closeAllModals();
            });
        });

        // Click outside modal to close
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.closeAllModals();
                }
            });
        });

        // Calendar navigation
        document.getElementById('prevMonth').addEventListener('click', () => {
            views.prevMonth();
        });

        document.getElementById('nextMonth').addEventListener('click', () => {
            views.nextMonth();
        });

        // Table modal
        document.getElementById('createTable').addEventListener('click', () => {
            this.createTable();
        });

        document.getElementById('cancelTable').addEventListener('click', () => {
            this.closeModal('tableModal');
        });

        document.getElementById('addFieldBtn').addEventListener('click', () => {
            this.addFieldInput();
        });

        // Record modal
        document.getElementById('saveRecord').addEventListener('click', () => {
            this.saveRecord();
        });

        document.getElementById('cancelRecord').addEventListener('click', () => {
            this.closeModal('recordModal');
        });

        // Fields modal
        document.getElementById('closeFields').addEventListener('click', () => {
            this.closeModal('fieldsModal');
        });

        document.getElementById('addNewField').addEventListener('click', () => {
            this.addNewField();
        });
    }

    // Update table list dropdown
    updateTableList() {
        const select = document.getElementById('tableSelect');
        const tables = db.getTables();

        select.innerHTML = '<option value="">Select a table...</option>' +
            tables.map(table => 
                `<option value="${table.id}">${table.name}</option>`
            ).join('');

        // Select current table if set
        if (views.currentTableId) {
            select.value = views.currentTableId;
        }
    }

    // Select a table
    selectTable(tableId) {
        views.setTable(tableId);
        document.getElementById('tableSelect').value = tableId;
    }

    // Update sync status indicator
    updateSyncStatus() {
        const status = storage.getStatus();
        const statusEl = document.getElementById('syncStatus');
        const syncBtn = document.getElementById('syncBtn');

        if (status.type === 'filen') {
            statusEl.textContent = status.connected ? 'Connected to filen.io' : 'Disconnected';
            syncBtn.style.display = 'flex';
        } else {
            statusEl.textContent = 'Local Storage';
            syncBtn.style.display = 'none';
        }

        if (status.syncing) {
            syncBtn.classList.add('syncing');
        } else {
            syncBtn.classList.remove('syncing');
        }
    }

    // Sync data
    async syncData() {
        const syncBtn = document.getElementById('syncBtn');
        syncBtn.classList.add('syncing');

        try {
            await storage.sync();
            await db.init();
            alert('Data synced successfully!');
        } catch (error) {
            console.error('Sync failed:', error);
            alert('Sync failed. Check console for details.');
        } finally {
            syncBtn.classList.remove('syncing');
        }
    }

    // TABLE MODAL

    showTableModal() {
        const modal = document.getElementById('tableModal');
        document.getElementById('tableName').value = '';
        document.getElementById('initialFields').innerHTML = '';
        
        // Add a few default field inputs
        for (let i = 0; i < 3; i++) {
            this.addFieldInput();
        }

        modal.classList.add('active');
    }

    addFieldInput(field = null) {
        const container = document.getElementById('initialFields');
        const fieldId = 'field_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);

        const fieldHtml = `
            <div class="form-group" data-field-id="${fieldId}">
                <div style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem;">
                    <input type="text" placeholder="Field name" class="field-name-input" 
                           value="${field?.name || ''}" style="flex: 2;">
                    <select class="field-type-input" style="flex: 1;">
                        <option value="text" ${field?.type === 'text' ? 'selected' : ''}>Text</option>
                        <option value="textarea" ${field?.type === 'textarea' ? 'selected' : ''}>Long Text</option>
                        <option value="number" ${field?.type === 'number' ? 'selected' : ''}>Number</option>
                        <option value="select" ${field?.type === 'select' ? 'selected' : ''}>Select</option>
                        <option value="date" ${field?.type === 'date' ? 'selected' : ''}>Date</option>
                        <option value="checkbox" ${field?.type === 'checkbox' ? 'selected' : ''}>Checkbox</option>
                        <option value="email" ${field?.type === 'email' ? 'selected' : ''}>Email</option>
                        <option value="url" ${field?.type === 'url' ? 'selected' : ''}>URL</option>
                    </select>
                    <button type="button" onclick="this.closest('.form-group').remove()" 
                            class="btn-icon" style="padding: 0.5rem;">×</button>
                </div>
                <div class="field-options" style="display: ${field?.type === 'select' ? 'block' : 'none'};">
                    <input type="text" placeholder="Options (comma-separated)" 
                           class="field-options-input"
                           value="${field?.options?.join(', ') || ''}">
                </div>
            </div>
        `;

        container.insertAdjacentHTML('beforeend', fieldHtml);

        // Add listener to show/hide options input
        const fieldGroup = container.querySelector(`[data-field-id="${fieldId}"]`);
        const typeSelect = fieldGroup.querySelector('.field-type-input');
        const optionsDiv = fieldGroup.querySelector('.field-options');

        typeSelect.addEventListener('change', () => {
            optionsDiv.style.display = typeSelect.value === 'select' ? 'block' : 'none';
        });
    }

    async createTable() {
        const name = document.getElementById('tableName').value.trim();
        
        if (!name) {
            alert('Please enter a table name');
            return;
        }

        // Collect fields
        const fields = [];
        document.querySelectorAll('#initialFields .form-group').forEach(group => {
            const nameInput = group.querySelector('.field-name-input');
            const typeSelect = group.querySelector('.field-type-input');
            const optionsInput = group.querySelector('.field-options-input');

            const fieldName = nameInput.value.trim();
            if (fieldName) {
                const field = {
                    name: fieldName,
                    type: typeSelect.value,
                    required: false
                };

                if (typeSelect.value === 'select' && optionsInput) {
                    const options = optionsInput.value
                        .split(',')
                        .map(opt => opt.trim())
                        .filter(opt => opt);
                    
                    if (options.length > 0) {
                        field.options = options;
                    }
                }

                fields.push(field);
            }
        });

        try {
            const tableId = await db.createTable(name, fields);
            this.closeModal('tableModal');
            this.selectTable(tableId);
        } catch (error) {
            console.error('Failed to create table:', error);
            alert('Failed to create table. Check console for details.');
        }
    }

    // RECORD MODAL

    showRecordModal(record = null) {
        if (!views.currentTableId) return;

        const modal = document.getElementById('recordModal');
        const title = document.getElementById('modalTitle');
        const form = document.getElementById('recordForm');

        title.textContent = record ? 'Edit Record' : 'New Record';

        // Get fields for current table
        const fields = db.getFields(views.currentTableId);

        // Build form
        form.innerHTML = fields.map(field => {
            const value = record ? record[field.name] : '';
            return this.createFieldInput(field, value);
        }).join('');

        // Store record ID if editing
        form.dataset.recordId = record ? record.id : '';

        modal.classList.add('active');
    }

    createFieldInput(field, value = '') {
        const fieldId = 'input_' + field.name.replace(/\s+/g, '_');

        let input = '';
        switch (field.type) {
            case 'textarea':
                input = `<textarea id="${fieldId}" name="${field.name}" 
                         ${field.required ? 'required' : ''}>${value}</textarea>`;
                break;

            case 'select':
                input = `<select id="${fieldId}" name="${field.name}" 
                         ${field.required ? 'required' : ''}>
                    <option value="">Select...</option>
                    ${(field.options || []).map(opt => 
                        `<option value="${opt}" ${value === opt ? 'selected' : ''}>${opt}</option>`
                    ).join('')}
                </select>`;
                break;

            case 'checkbox':
                input = `<input type="checkbox" id="${fieldId}" name="${field.name}" 
                         ${value ? 'checked' : ''}>`;
                break;

            case 'date':
                input = `<input type="date" id="${fieldId}" name="${field.name}" 
                         value="${value}" ${field.required ? 'required' : ''}>`;
                break;

            case 'number':
                input = `<input type="number" id="${fieldId}" name="${field.name}" 
                         value="${value}" ${field.required ? 'required' : ''}>`;
                break;

            case 'email':
                input = `<input type="email" id="${fieldId}" name="${field.name}" 
                         value="${value}" ${field.required ? 'required' : ''}>`;
                break;

            case 'url':
                input = `<input type="url" id="${fieldId}" name="${field.name}" 
                         value="${value}" ${field.required ? 'required' : ''}>`;
                break;

            default:
                input = `<input type="text" id="${fieldId}" name="${field.name}" 
                         value="${value}" ${field.required ? 'required' : ''}>`;
        }

        return `
            <div class="form-group">
                <label for="${fieldId}">${field.name}${field.required ? ' *' : ''}</label>
                ${input}
            </div>
        `;
    }

    async saveRecord() {
        const form = document.getElementById('recordForm');
        const recordId = form.dataset.recordId;

        // Collect form data
        const formData = new FormData(form);
        const data = {};

        for (const [key, value] of formData.entries()) {
            data[key] = value;
        }

        // Handle checkboxes (they won't be in formData if unchecked)
        const fields = db.getFields(views.currentTableId);
        fields.forEach(field => {
            if (field.type === 'checkbox' && !(field.name in data)) {
                data[field.name] = false;
            } else if (field.type === 'checkbox') {
                data[field.name] = true;
            }
        });

        try {
            if (recordId) {
                await db.updateRecord(views.currentTableId, recordId, data);
            } else {
                await db.createRecord(views.currentTableId, data);
            }

            this.closeModal('recordModal');
            views.render();
        } catch (error) {
            alert(error.message);
        }
    }

    // FIELDS MODAL

    showFieldsModal() {
        if (!views.currentTableId) return;

        const modal = document.getElementById('fieldsModal');
        this.renderFieldsList();
        modal.classList.add('active');
    }

    renderFieldsList() {
        const container = document.getElementById('fieldsList');
        const fields = db.getFields(views.currentTableId);

        container.innerHTML = fields.map(field => `
            <div class="field-item" data-field-name="${field.name}">
                <div class="field-info">
                    <div class="field-name">${field.name}</div>
                    <div class="field-type">${field.type}${field.required ? ' (required)' : ''}</div>
                </div>
                <div class="field-actions">
                    <button onclick="app.editField('${field.name}')" class="btn-icon">✎</button>
                    <button onclick="app.deleteField('${field.name}')" class="btn-icon">×</button>
                </div>
            </div>
        `).join('');
    }

    async addNewField() {
        const name = prompt('Field name:');
        if (!name) return;

        const type = prompt('Field type (text, textarea, number, select, date, checkbox, email, url):', 'text');
        if (!type) return;

        const field = { name, type, required: false };

        if (type === 'select') {
            const optionsStr = prompt('Options (comma-separated):');
            if (optionsStr) {
                field.options = optionsStr.split(',').map(opt => opt.trim()).filter(opt => opt);
            }
        }

        await db.addField(views.currentTableId, field);
        this.renderFieldsList();
    }

    async editField(fieldName) {
        const field = db.getField(views.currentTableId, fieldName);
        if (!field) return;

        const newName = prompt('Field name:', field.name);
        if (!newName) return;

        const newField = { ...field, name: newName };

        if (field.type === 'select') {
            const optionsStr = prompt('Options (comma-separated):', field.options?.join(', ') || '');
            if (optionsStr) {
                newField.options = optionsStr.split(',').map(opt => opt.trim()).filter(opt => opt);
            }
        }

        await db.updateField(views.currentTableId, fieldName, newField);
        this.renderFieldsList();
        views.render();
    }

    async deleteField(fieldName) {
        if (!confirm(`Delete field "${fieldName}"? This will remove the field from all records.`)) {
            return;
        }

        await db.deleteField(views.currentTableId, fieldName);
        this.renderFieldsList();
        views.render();
    }

    // MODAL UTILITIES

    closeModal(modalId) {
        document.getElementById(modalId).classList.remove('active');
    }

    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('active');
        });
    }
}

// Create singleton instance
const app = new Application();

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
    app.init();
});
