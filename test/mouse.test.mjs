import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import MouseMeshInteraction from '../module/three_mmi.js';

function setup(t) {
	const previous = globalThis.window;
	globalThis.window = Object.assign(new EventTarget(), { innerWidth: 200, innerHeight: 200 });
	t.after(() => {
		if (previous === undefined) delete globalThis.window;
		else globalThis.window = previous;
	});

	const scene = new THREE.Scene();
	const group = new THREE.Group();
	const box = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
	box.name = 'box';
	group.add(box);
	scene.add(group);
	scene.updateMatrixWorld();
	const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
	camera.position.z = 5;
	camera.updateMatrixWorld();

	const interaction = new MouseMeshInteraction(scene, camera);
	function send(type, clientX, clientY) {
		window.dispatchEvent(Object.assign(new Event(type), { clientX, clientY }));
		interaction.update();
	}
	return { box, interaction, send };
}

test('enter and leave a nested mesh once per boundary crossing', t => {
	const { box, interaction, send } = setup(t);
	const events = [];
	for (const type of ['mouseenter', 'mouseleave']) {
		interaction.addHandler('box', type, mesh => {
			assert.equal(mesh, box);
			events.push(type);
		});
	}
	send('mousemove', 100, 100);
	send('mousemove', 101, 101);
	send('mousemove', 0, 0);
	send('mousemove', 1, 1);
	send('mousemove', 100, 100);
	assert.deepEqual(events, ['mouseenter', 'mouseleave', 'mouseenter']);
});

test('a click is delivered once and only to the intersected mesh', t => {
	const { box, interaction, send } = setup(t);
	const hits = [];
	interaction.addHandler('other', 'click', () => assert.fail('wrong mesh'));
	interaction.addHandler('box', 'click', mesh => hits.push(mesh));
	send('mousemove', 100, 100);
	send('click', 100, 100);
	interaction.update();
	send('mousemove', 0, 0);
	send('click', 0, 0);
	assert.equal(hits.length, 1);
	assert.equal(hits[0], box);
});
