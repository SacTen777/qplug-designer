// buttomArea.js – messages in the bottom bar (center), version at the right
function showAlert(type, message, time) {
  var duration = time || 8000;
  const alertContainer = document.getElementById('alert-container');
  const alertDiv = document.createElement('div');
  alertDiv.className = 'alert';
  alertDiv.innerHTML = '<b></b>&nbsp;' + message;

  if (type === 'error') alertDiv.style.backgroundColor = '#ff7070';
  else if (type === 'warning') alertDiv.style.backgroundColor = '#ffbe99';
  else alertDiv.style.backgroundColor = '#99c9ff';

  // remove older identical alerts
  Array.from(alertContainer.children).forEach(child => {
    if (child.innerHTML === alertDiv.innerHTML) alertContainer.removeChild(child);
  });

  if (alertContainer.children.length >= 5) alertContainer.removeChild(alertContainer.firstChild);

  alertContainer.appendChild(alertDiv);

  setTimeout(() => { alertDiv.style.opacity = '1'; }, 1);

  setTimeout(() => {
    alertDiv.style.opacity = '0';
    setTimeout(() => {
      if (alertDiv.parentNode) alertContainer.removeChild(alertDiv);
    }, 200);
  }, duration);
}
