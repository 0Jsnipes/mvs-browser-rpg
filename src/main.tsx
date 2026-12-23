// Each mode owns its controls and save. Only load its engine on demand.
const academy = new URLSearchParams(location.search).has('academy')
const launch = academy ? import('./academy') : import('./eclipse/index')
void launch.catch((error) => {
  console.error(error)
  const boot = document.getElementById('boot')
  if (!boot) return
  const message = boot.querySelector('p')
  if (message) message.textContent = 'The game could not load. Check your connection and try again.'
  const retry = document.createElement('button')
  retry.textContent = 'Retry'
  retry.style.cssText = 'padding:12px 32px;font:inherit;color:#fff;background:#8c1b38;border:1px solid #f5d496'
  retry.onclick = () => location.reload()
  boot.append(retry)
})
