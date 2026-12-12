import Konva from 'konva';
import './styles.css';

const host = document.querySelector('#drawing-board');
const colorInput = document.querySelector('#color');
const sizeInput = document.querySelector('#size');
const sizeValue = document.querySelector('#size-value');
const undoButton = document.querySelector('#undo');
const redoButton = document.querySelector('#redo');
const toolButtons = [...document.querySelectorAll('[data-tool]')];

let activeTool = 'pen';
let drawing = false;
let activeShape = null;
let history = [];
let historyIndex = -1;

const stage = new Konva.Stage({ container: host, width: 900, height: 520 });
const layer = new Konva.Layer();
stage.add(layer);
const background = new Konva.Rect({
  x: 0, y: 0, width: stage.width(), height: stage.height(),
  fill: '#fffefa', listening: false, name: 'paper'
});
layer.add(background);
layer.draw();

function persistHistory() {
  const snapshot = layer.toJSON();
  history = history.slice(0, historyIndex + 1);
  history.push(snapshot);
  historyIndex = history.length - 1;
  updateHistoryButtons();
}
function updateHistoryButtons() {
  undoButton.disabled = historyIndex <= 0;
  redoButton.disabled = historyIndex >= history.length - 1;
}
function restore(index) {
  if (index < 0 || index >= history.length) return;
  const saved = Konva.Node.create(history[index]);
  layer.destroyChildren();
  saved.getChildren().forEach(node => {
    if (node.name() === 'paper') node.listening(false);
    layer.add(node);
  });
  layer.draw();
  historyIndex = index;
  updateHistoryButtons();
}
function pointerPosition() {
  return stage.getPointerPosition();
}
function addShape(shape) {
  layer.add(shape);
  layer.draw();
}
function setTool(tool) {
  activeTool = tool;
  toolButtons.forEach(button => {
    const selected = button.dataset.tool === tool;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}
toolButtons.forEach(button => button.addEventListener('click', () => setTool(button.dataset.tool)));

stage.on('pointerdown', () => {
  const pos = pointerPosition();
  if (!pos) return;
  drawing = true;
  const stroke = activeTool === 'eraser' ? '#fffefa' : colorInput.value;
  const width = Number(sizeInput.value) * (activeTool === 'eraser' ? 3 : 1);

  if (activeTool === 'pen' || activeTool === 'eraser') {
    activeShape = new Konva.Line({
      points: [pos.x, pos.y], stroke, strokeWidth: width,
      lineCap: 'round', lineJoin: 'round', tension: 0.25,
      listening: false
    });
  } else if (activeTool === 'line') {
    activeShape = new Konva.Line({
      points: [pos.x, pos.y, pos.x, pos.y],
      stroke: colorInput.value, strokeWidth: width,
      lineCap: 'round', lineJoin: 'round', listening: false
    });
  } else if (activeTool === 'rect') {
    activeShape = new Konva.Rect({
      x: pos.x, y: pos.y, width: 0, height: 0,
      stroke: colorInput.value, strokeWidth: width, listening: false
    });
  } else if (activeTool === 'circle') {
    activeShape = new Konva.Ellipse({
      x: pos.x, y: pos.y, radiusX: 0, radiusY: 0,
      stroke: colorInput.value, strokeWidth: width, listening: false
    });
  }
  if (activeShape) addShape(activeShape);
});

stage.on('pointermove', () => {
  if (!drawing || !activeShape) return;
  const pos = pointerPosition();
  if (!pos) return;
  if (activeTool === 'pen' || activeTool === 'eraser') {
    activeShape.points([...activeShape.points(), pos.x, pos.y]);
  } else if (activeTool === 'line') {
    const points = activeShape.points();
    activeShape.points([points[0], points[1], pos.x, pos.y]);
  } else if (activeTool === 'rect') {
    const x = activeShape.x(), y = activeShape.y();
    activeShape.width(pos.x - x);
    activeShape.height(pos.y - y);
  } else if (activeTool === 'circle') {
    const x = activeShape.x(), y = activeShape.y();
    activeShape.radiusX(Math.abs(pos.x - x));
    activeShape.radiusY(Math.abs(pos.y - y));
  }
  layer.batchDraw();
});

function finishDrawing() {
  if (!drawing) return;
  drawing = false;
  activeShape = null;
  persistHistory();
}
stage.on('pointerup pointerleave', finishDrawing);

sizeInput.addEventListener('input', () => {
  sizeValue.value = Number(sizeInput.value).toLocaleString('fa-IR');
});
undoButton.addEventListener('click', () => restore(historyIndex - 1));
redoButton.addEventListener('click', () => restore(historyIndex + 1));
document.querySelector('#clear').addEventListener('click', () => {
  layer.destroyChildren();
  layer.add(background.clone({ listening: false }));
  layer.draw();
  persistHistory();
});
document.querySelector('#save').addEventListener('click', () => {
  const uri = stage.toDataURL({ pixelRatio: 2 });
  const link = document.createElement('a');
  link.href = uri;
  link.download = 'my-artwork.png';
  link.click();
});

function resizeStage() {
  const width = Math.max(280, host.clientWidth);
  const height = Math.max(300, Math.round(width * 0.58));
  const scale = width / 900;
  stage.width(width);
  stage.height(height);
  stage.scale({ x: scale, y: scale });
  layer.batchDraw();
}
new ResizeObserver(resizeStage).observe(host);
resizeStage();
persistHistory();