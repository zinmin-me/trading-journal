'use client';

import {useRef, useState} from 'react';
import {useFormStatus} from 'react-dom';
import {FileImage, Upload} from 'lucide-react';
import {uploadAttachment} from '@/app/actions';
import {SelectControl} from '@/components/select-control';

function Submit() {
  const {pending} = useFormStatus();
  return <button className="button primary attachment-submit" disabled={pending}><Upload aria-hidden="true" /> {pending ? 'Uploading…' : 'Upload screenshot'}</button>;
}

export function AttachmentUpload({tradeId}: {tradeId: string}) {
  const input = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [dragging, setDragging] = useState(false);

  return (
    <form action={uploadAttachment} className="form-section attachment-form">
      <input type="hidden" name="trade_id" value={tradeId} />
      <div className="field">
        <label htmlFor="screenshot">Chart image</label>
        <div
          className={`attachment-dropzone${dragging ? ' is-dragging' : ''}`}
          onDragOver={event => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={event => {
            event.preventDefault();
            setDragging(false);
            if (input.current && event.dataTransfer.files.length) {
              input.current.files = event.dataTransfer.files;
              setName(event.dataTransfer.files[0].name);
            }
          }}
        >
          <span className="attachment-dropzone-icon"><FileImage aria-hidden="true" /></span>
          <strong>{name || 'Drop a chart here'}</strong>
          <p>{name ? 'Ready to upload' : 'PNG, JPEG, or WebP · max 10 MB'}</p>
          <label className="button" htmlFor="screenshot"><Upload aria-hidden="true" /> Choose file</label>
          <input
            ref={input}
            id="screenshot"
            name="file"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            required
            onChange={event => setName(event.target.files?.[0]?.name ?? '')}
          />
        </div>
      </div>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="attachment_type">Category</label>
          <SelectControl id="attachment_type" name="attachment_type">
            {['PRE_TRADE', 'ENTRY', 'MANAGEMENT', 'EXIT', 'POST_TRADE', 'OTHER'].map(value => <option key={value}>{value}</option>)}
          </SelectControl>
        </div>
        <div className="field">
          <label htmlFor="timeframe">Timeframe</label>
          <input id="timeframe" name="timeframe" className="input" placeholder="15m" />
        </div>
      </div>
      <div className="field">
        <label htmlFor="caption">Caption</label>
        <input id="caption" name="caption" className="input" placeholder="What should you remember about this chart?" />
      </div>
      <Submit />
    </form>
  );
}
