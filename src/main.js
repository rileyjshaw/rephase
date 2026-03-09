import './style.css';

const app = document.querySelector('#app');

function createDropPrompt() {
	const prompt = document.createElement('div');
	prompt.className = 'drop-prompt';
	const text = document.createElement('p');
	text.className = 'drop-prompt-text';
	text.textContent = 'Drag in a tiling image, then use your mouse to choose a new origin. Press Enter to save.';
	prompt.appendChild(text);
	const corners = ['tl', 'tr', 'bl', 'br'];
	corners.forEach(c => {
		const div = document.createElement('div');
		div.className = `corner corner-${c}`;
		prompt.appendChild(div);
	});
	return prompt;
}

function showDropPrompt() {
	app.innerHTML = '';
	app.appendChild(createDropPrompt());
}

let canvas = null;
let sourceImage = null;
let originX = 0;
let originY = 0;
let saveFilename = '';
let saveMime = 'image/png';
let saveExtension = 'png';

function drawRephased() {
	if (!canvas || !sourceImage) return;
	const w = canvas.width;
	const h = canvas.height;
	const ox = Math.floor(originX);
	const oy = Math.floor(originY);
	const ctx = canvas.getContext('2d');
	ctx.clearRect(0, 0, w, h);
	if (ox === 0 && oy === 0) {
		ctx.drawImage(sourceImage, 0, 0);
		return;
	}
	// Top-left: source (ox, oy) -> (w, h) into (0, 0)
	ctx.drawImage(sourceImage, ox, oy, w - ox, h - oy, 0, 0, w - ox, h - oy);
	// Top-right: source (0, oy) -> (ox, h) into (w-ox, 0)
	if (ox > 0) ctx.drawImage(sourceImage, 0, oy, ox, h - oy, w - ox, 0, ox, h - oy);
	// Bottom-left: source (ox, 0) -> (w, oy) into (0, h-oy)
	if (oy > 0) ctx.drawImage(sourceImage, ox, 0, w - ox, oy, 0, h - oy, w - ox, oy);
	// Bottom-right: source (0, 0) -> (ox, oy) into (w-ox, h-oy)
	if (ox > 0 && oy > 0) ctx.drawImage(sourceImage, 0, 0, ox, oy, w - ox, h - oy, ox, oy);
}

function displayImage(img, filename, mime, ext) {
	sourceImage = img;
	saveFilename = filename.replace(/\.[^.]+$/, '') + '_rephased';
	saveMime = mime;
	saveExtension = ext;
	originX = 0;
	originY = 0;

	app.innerHTML = '';
	canvas = document.createElement('canvas');
	canvas.width = img.naturalWidth;
	canvas.height = img.naturalHeight;
	app.appendChild(canvas);
	drawRephased();

	canvas.addEventListener('mousemove', e => {
		const rect = canvas.getBoundingClientRect();
		const scaleX = canvas.width / rect.width;
		const scaleY = canvas.height / rect.height;
		const x = (e.clientX - rect.left) * scaleX;
		const y = (e.clientY - rect.top) * scaleY;
		originX = ((canvas.width - x) % canvas.width + canvas.width) % canvas.width;
		originY = ((canvas.height - y) % canvas.height + canvas.height) % canvas.height;
		drawRephased();
	});
}

function onKeyDown(e) {
	if (e.key !== 'Enter' || !canvas) return;
	e.preventDefault();
	canvas.toBlob(
		blob => {
			const a = document.createElement('a');
			a.href = URL.createObjectURL(blob);
			a.download = `${saveFilename}.${saveExtension}`;
			a.click();
			URL.revokeObjectURL(a.href);
		},
		saveMime,
		1,
	);
}

function loadDroppedFile(file) {
	if (!file.type.startsWith('image/')) return;
	const ext = file.name.includes('.') ? file.name.split('.').pop() : 'png';
	const mime = file.type || 'image/png';
	const reader = new FileReader();
	reader.onload = () => {
		const img = new Image();
		img.onload = () => displayImage(img, file.name, mime, ext);
		img.src = reader.result;
	};
	reader.readAsDataURL(file);
}

function setupDrop() {
	app.addEventListener('dragover', e => {
		e.preventDefault();
	});
	app.addEventListener('drop', e => {
		e.preventDefault();
		const file = e.dataTransfer?.files?.[0];
		if (file) loadDroppedFile(file);
	});
}

document.addEventListener('keydown', onKeyDown);
showDropPrompt();
setupDrop();
