// Keep the existing academy storyline, debug arena and its saves available.
if (new URLSearchParams(location.search).has('academy')) {
  void import('./academy')
} else {
  void import('./eclipse/index')
}
