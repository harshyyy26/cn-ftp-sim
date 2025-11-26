// client.js - readonly client page
document.addEventListener('DOMContentLoaded', () => {
  const filesBody = document.getElementById('files-body');
  const refreshBtn = document.getElementById('refresh-btn');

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
          tr.appendChild(td);
          filesBody.appendChild(tr);
          return;
        }
        files.forEach(filename => {
          const tr = document.createElement('tr');
          const nameTd = document.createElement('td');
          nameTd.textContent = filename;

          const actionsTd = document.createElement('td');
          const dlBtn = document.createElement('button');
          dlBtn.textContent = 'Download';
          dlBtn.className = 'primary';
          dlBtn.addEventListener('click', () => {
            const url = `/download/${encodeURIComponent(filename)}`;
            window.location = url;
          });

          actionsTd.appendChild(dlBtn);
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

  refreshBtn.addEventListener('click', fetchFiles);
  fetchFiles();
});
