const PROTECTED_ARRAY_KEY = '3,8,12,17,23,31,38,42,56';

export const SUPPORTED_VISUAL_TYPES = [
  'binary_search',
  'linear_search',
  'sorting',
  'stack',
  'queue',
];

export function isProtectedExercise(arr, target) {
  if (!Array.isArray(arr)) return false;
  return arr.join(',') === PROTECTED_ARRAY_KEY && Number(target) === 31;
}

export function generateBinarySearchSteps(rawArr, rawTarget) {
  let arr = Array.isArray(rawArr) && rawArr.length >= 3 ? rawArr.map(Number).filter(Number.isFinite) : [4, 9, 15, 22, 30, 41];
  arr = [...arr].sort((a, b) => a - b);
  let target = Number.isFinite(Number(rawTarget)) ? Number(rawTarget) : arr[Math.floor(arr.length * 0.65)];

  if (isProtectedExercise(arr, target)) {
    arr = [4, 9, 15, 22, 30, 41];
    target = 22;
  }

  const steps = [];
  let low = 0;
  let high = arr.length - 1;
  const eliminated = new Set();

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const val = arr[mid];
    if (val === target) {
      steps.push({
        visualType: 'binary_search',
        elements: [...arr],
        highlightedIndices: [mid],
        pointers: { low, mid, high },
        eliminatedIndices: Array.from(eliminated),
        explanation: `mid = floor((${low}+${high})/2) = ${mid}. arr[${mid}] = ${val} equals target ${target}. Found!`,
        narration: `Middle index ${mid} has value ${val}, which equals target ${target}. Target found!`,
      });
      break;
    } else if (val < target) {
      for (let i = low; i <= mid; i += 1) eliminated.add(i);
      steps.push({
        visualType: 'binary_search',
        elements: [...arr],
        highlightedIndices: [mid],
        pointers: { low, mid, high },
        eliminatedIndices: Array.from(eliminated),
        explanation: `mid = ${mid} (${val}) < ${target}. Discard left half and set low = ${mid + 1}.`,
        narration: `Middle value ${val} is smaller than ${target}, so we discard the left half and move low to ${mid + 1}.`,
      });
      low = mid + 1;
    } else {
      for (let i = mid; i <= high; i += 1) eliminated.add(i);
      steps.push({
        visualType: 'binary_search',
        elements: [...arr],
        highlightedIndices: [mid],
        pointers: { low, mid, high },
        eliminatedIndices: Array.from(eliminated),
        explanation: `mid = ${mid} (${val}) > ${target}. Discard right half and set high = ${mid - 1}.`,
        narration: `Middle value ${val} is greater than ${target}, so we discard the right half and move high to ${mid - 1}.`,
      });
      high = mid - 1;
    }
  }

  return steps;
}

export function generateLinearSearchSteps(rawArr, rawTarget) {
  const arr = Array.isArray(rawArr) && rawArr.length >= 3 ? rawArr.map(Number).filter(Number.isFinite) : [12, 5, 19, 8, 25];
  const target = Number.isFinite(Number(rawTarget)) ? Number(rawTarget) : arr[Math.min(2, arr.length - 1)];
  const steps = [];
  const eliminated = [];

  for (let i = 0; i < arr.length; i += 1) {
    const found = arr[i] === target;
    steps.push({
      visualType: 'linear_search',
      elements: [...arr],
      highlightedIndices: [i],
      pointers: { current: i },
      eliminatedIndices: [...eliminated],
      explanation: found
        ? `Index ${i}: arr[${i}] = ${arr[i]} equals ${target}. Found!`
        : `Index ${i}: arr[${i}] = ${arr[i]} != ${target}. Move to next index.`,
      narration: found
        ? `At index ${i}, ${arr[i]} matches ${target}. Search complete.`
        : `Checking index ${i}, value ${arr[i]} does not match ${target}.`,
    });
    if (found) break;
    eliminated.push(i);
  }
  return steps;
}

export function generateSortingSteps(rawArr) {
  const arr = Array.isArray(rawArr) && rawArr.length >= 3 ? rawArr.map(Number).filter(Number.isFinite).slice(0, 7) : [18, 7, 24, 11, 5];
  const a = [...arr];
  const steps = [];

  for (let i = 0; i < a.length - 1; i += 1) {
    for (let j = 0; j < a.length - 1 - i; j += 1) {
      const swap = a[j] > a[j + 1];
      if (swap) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
      }
      steps.push({
        visualType: 'sorting',
        elements: [...a],
        highlightedIndices: [j, j + 1],
        pointers: { i: j, j: j + 1 },
        eliminatedIndices: [],
        explanation: swap
          ? `Compared indices ${j} and ${j + 1}: swapped so ${a[j]} comes before ${a[j + 1]}.`
          : `Compared ${a[j]} and ${a[j + 1]}: already in ascending order.`,
        narration: swap
          ? `Swapped ${a[j + 1]} and ${a[j]} to keep ascending order.`
          : `${a[j]} and ${a[j + 1]} are already in order.`,
      });
    }
  }
  return steps;
}

export function generateStackSteps() {
  return [
    {
      visualType: 'stack',
      elements: [10],
      highlightedIndices: [0],
      pointers: { top: 0 },
      eliminatedIndices: [],
      explanation: 'Push 10 onto the empty stack. Top is index 0.',
      narration: 'Push 10 onto the stack.',
    },
    {
      visualType: 'stack',
      elements: [10, 25],
      highlightedIndices: [1],
      pointers: { top: 1 },
      eliminatedIndices: [],
      explanation: 'Push 25 onto the stack. Top moves to index 1 (LIFO).',
      narration: 'Push 25 onto the top of the stack.',
    },
    {
      visualType: 'stack',
      elements: [10],
      highlightedIndices: [0],
      pointers: { top: 0 },
      eliminatedIndices: [],
      explanation: 'Pop removes 25 from the top. Top returns to 10.',
      narration: 'Pop removes 25, leaving 10 at the top.',
    },
  ];
}

export function generateQueueSteps() {
  return [
    {
      visualType: 'queue',
      elements: [10, 20],
      highlightedIndices: [0, 1],
      pointers: { front: 0, rear: 1 },
      eliminatedIndices: [],
      explanation: 'Enqueue 10 and 20. Front is 10, Rear is 20 (FIFO).',
      narration: 'Enqueue 10 and 20 into the queue.',
    },
    {
      visualType: 'queue',
      elements: [10, 20, 30],
      highlightedIndices: [2],
      pointers: { front: 0, rear: 2 },
      eliminatedIndices: [],
      explanation: 'Enqueue 30 at the rear. Front remains 10.',
      narration: 'Enqueue 30 at the rear of the queue.',
    },
    {
      visualType: 'queue',
      elements: [20, 30],
      highlightedIndices: [0],
      pointers: { front: 0, rear: 1 },
      eliminatedIndices: [],
      explanation: 'Dequeue removes 10 from the front. New front is 20.',
      narration: 'Dequeue removes 10 from the front, leaving 20 and 30.',
    },
  ];
}

export function buildValidatedWhiteboard(visualRequest) {
  if (!visualRequest || !SUPPORTED_VISUAL_TYPES.includes(visualRequest.visualType)) {
    return null;
  }

  let steps;
  switch (visualRequest.visualType) {
    case 'binary_search':
      steps = generateBinarySearchSteps(visualRequest.array, visualRequest.target);
      break;
    case 'linear_search':
      steps = generateLinearSearchSteps(visualRequest.array, visualRequest.target);
      break;
    case 'sorting':
      steps = generateSortingSteps(visualRequest.array);
      break;
    case 'stack':
      steps = generateStackSteps();
      break;
    case 'queue':
      steps = generateQueueSteps();
      break;
    default:
      return null;
  }

  return {
    title: String(visualRequest.title || `${visualRequest.visualType.replace('_', ' ')} Live Demo`),
    visualType: visualRequest.visualType,
    steps,
  };
}
