'use client';
import { useRef, useState } from 'react';

export function ImageButton({ label, onPick }) {
  function change(e) {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 3_000_000) return alert('Choose an image under 3 MB');
    const reader = new FileReader();
    reader.onload = () => onPick(reader.result);
    reader.readAsDataURL(file);
  }
  return <label className="file">{label}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={change} /></label>;
}

export function PublishForm({ onSubmit }) {
  const editor = useRef(null);
  const [kind, setKind] = useState('patent');
  const format = command => { editor.current.focus(); document.execCommand(command); };
  function link() {
    const selection = window.getSelection();
    if (selection.isCollapsed) return alert('Select the text to link first');
    const range = selection.getRangeAt(0).cloneRange();
    const url = window.prompt('Link address (https://…)');
    if (!/^(https?:\/\/|mailto:)/i.test(url || '')) return;
    editor.current.focus();
    selection.removeAllRanges();
    selection.addRange(range);
    document.execCommand('createLink', false, url);
  }
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await onSubmit({ kind, title: new FormData(form).get('title'), summary: editor.current.innerHTML })) { form.reset(); editor.current.innerHTML = ''; }
  }
  const tools = [['Bold', 'bold'], ['Italic', 'italic'], ['Underline', 'underline'], ['List', 'insertUnorderedList']];
  const keep = e => e.preventDefault(); // keeps the text selection when a tool is clicked
  return <form onSubmit={submit}><h3>Publish to the public site</h3>
    <label>Type<select value={kind} onChange={e => setKind(e.target.value)}><option value="patent">Patent</option><option value="work">Best work</option></select></label>
    <label>Title<input name="title" required /></label>
    <div>{tools.map(([name, command]) => <button type="button" key={command} onMouseDown={keep} onClick={() => format(command)}>{name}</button>)}
      <button type="button" onMouseDown={keep} onClick={link}>Link</button></div>
    <div ref={editor} className="editor rich" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="Description" />
    <button className="cta">Publish</button></form>;
}
