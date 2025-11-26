// admin.js - admin page with upload & delete (token hardcoded)
document.addEventListener('DOMContentLoaded', () => {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const progressArea = document.getElementById('progress-area');
  const filesBody = document.getElementById('files-body');
  const refreshBtn = document.getElementById('refresh-btn');

  // Hardcoded token (no need for token input field)
  function getToken() {
    return "admin123";
  }

  function createProgressElement(filename) {
    const wrapper = document.createElement('div');
    const label = document.createElement('div');
    label.textContent = `Uploading: ${filename}`;
    const progress = document.createElement('progress');
    progress.max = 100;
    progress.value = 0;
    progress.className = 'progress';
    wrapper.appendChild(label);
    wrapper.appendChild(progress);
    progressArea.appendChild(wrapper);
    return { wrapper, progress, label };
  }

  function uploadFile(file) {
    const token = getToken();

    const { wrapper, progress, label } = createProgressElement(file.name);
    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/upload', true);
    xhr.setRequestHeader('x-admin-token', token);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) {
        progress.value = Math.round((e.loaded / e.total) * 100);
      }
    };

    xhr.onload = () => {
      if (xhr.status === 200) {
        label.textContent = `Uploaded: ${file.name}`;
      } else {
        label.textContent = `Error uploading ${file.name}: ${xhr.status}`;
        label.style.color = 'red';
      }
      fetchFiles();
      setTimeout(() => wrapper.remove(), 2000);
    };

    xhr.onerror = () => {
      label.textContent = `Upload failed: ${file.name}`;
      label.style.color = 'red';
    };

    xhr.send(formData);
  }

  // Drag & Drop Upload
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });

  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });

  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    Array.from(e.dataTransfer.files).forEach(uploadFile);
  });

  dropZone.addEventListener('click', () => fileInput.click());
  
  fileInput.addEventListener('change', (e) => {
    Array.from(e.target.files).forEach(uploadFile);
    fileInput.value = ''; // reset
  });

  // Load and display file list
  function fetchFiles() {
    fetch('/files')
      .then(r => r.json())
      .then(files => {
        filesBody.innerHTML = '';

        if (!files || files.length === 0) {
          filesBody.innerHTML = '<tr><td colspan="2">No files available</td></tr>';
          return;
        }

        files.forEach(filename => {
          const tr = document.createElement('tr');

          const nameTd = document.createElement('td');
          nameTd.textContent = filename;

          const actionsTd = document.createElement('td');
          actionsTd.className = 'actions';

          const dlBtn = document.createElement('button');
          dlBtn.textContent = 'Download';
          dlBtn.className = 'primary';
          dlBtn.addEventListener('click', () => {
            window.location = `/download/${encodeURIComponent(filename)}`;
          });

          const delBtn = document.createElement('button');
          delBtn.textContent = 'Delete';
          delBtn.className = 'secondary';
          delBtn.addEventListener('click', () => {
            if (!confirm(`Delete "${filename}"?`)) return;

            fetch(`/delete/${encodeURIComponent(filename)}`, {
              method: 'DELETE',
              headers: {
                'x-admin-token': getToken()
              }
            })
            .then(r => r.json())
            .then(res => {
              if (res.success) fetchFiles();
              else alert('Error deleting file.');
            });
          });

          actionsTd.append(dlBtn, delBtn);
          tr.append(nameTd, actionsTd);
          filesBody.appendChild(tr);
        });
      });
  }

  refreshBtn.addEventListener('click', fetchFiles);

  // initial load
  fetchFiles();
});
