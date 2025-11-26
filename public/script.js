// script.js - frontend behavior

document.addEventListener('DOMContentLoaded', () => {
  const dropZone = document.getElementById('drop-zone');
  const fileInput = document.getElementById('file-input');
  const progressArea = document.getElementById('progress-area');
  const filesBody = document.getElementById('files-body');
  const refreshBtn = document.getElementById('refresh-btn');

  // Helpers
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

  // Upload via XHR to get progress
  function uploadFile(file) {
    const { wrapper, progress, label } = createProgressElement(file.name);
    const formData = new FormData();
    formData.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/upload', true);

    xhr.upload.onprogress = function (e) {
      if (e.lengthComputable) {
        const percent = Math.round((e.loaded / e.total) * 100);
        progress.value = percent;
      }
    };

    xhr.onload = function () {
      if (xhr.status === 200) {
        label.textContent = `Uploaded: ${file.name}`;
      } else {
        label.textContent = `Error uploading ${file.name}`;
        label.style.color = 'red';
      }
      // refresh file list after upload
      fetchFiles();
      // remove progress after a bit
      setTimeout(() => wrapper.remove(), 3000);
    };

    xhr.onerror = function () {
      label.textContent = `Upload failed: ${file.name}`;
      label.style.color = 'red';
      setTimeout(() => wrapper.remove(), 3000);
    };

    xhr.send(formData);
  }

  // Drag & drop handlers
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
    const files = Array.from(e.dataTransfer.files);
    files.forEach(uploadFile);
  });

  // Click to browse
  dropZone.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => {
    const files = Array.from(e.target.files);
    files.forEach(uploadFile);
    fileInput.value = '';
  });

  // Fetch and render file list
  function fetchFiles() {
    fetch('/files')
      .then(r => r.json())
      .then(files => {
        filesBody.innerHTML = '';
        if (!files || files.length === 0) {
          const tr = document.createElement('tr');
          const td = document.createElement('td');
          td.colSpan = 2;
          td.textContent = 'No files available';
          td.style.color = '#555';
          tr.appendChild(td);
          filesBody.appendChild(tr);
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
          dlBtn.addEventListener('click', () => {
            // Use encodeURIComponent
            const url = `/download/${encodeURIComponent(filename)}`;
            window.location = url; // triggers browser download
          });

          const delBtn = document.createElement('button');
          delBtn.textContent = 'Delete';
          delBtn.className = 'secondary';
          delBtn.addEventListener('click', () => {
            if (!confirm(`Delete "${filename}"?`)) return;
            fetch(`/delete/${encodeURIComponent(filename)}`, { method: 'DELETE' })
              .then(r => r.json())
              .then(res => {
                if (res && res.success) fetchFiles();
                else alert('Could not delete file');
              }).catch(() => alert('Delete request failed'));
          });

          actionsTd.appendChild(dlBtn);
          actionsTd.appendChild(delBtn);

          tr.appendChild(nameTd);
          tr.appendChild(actionsTd);
          filesBody.appendChild(tr);
        });
      })
      .catch(err => {
        filesBody.innerHTML = '<tr><td colspan="2">Error loading files</td></tr>';
        console.error(err);
      });
  }

  // refresh button
  refreshBtn.addEventListener('click', fetchFiles);

  // initial load
  fetchFiles();
});
