const states = new Map();

function setState(userId, state) {
  states.set(userId, state);
}

function getState(userId) {
  return states.get(userId);
}

function deleteState(userId) {
  states.delete(userId);
}

function hasState(userId) {
  return states.has(userId);
}

module.exports = {
  setState,
  getState,
  deleteState,
  hasState
};
