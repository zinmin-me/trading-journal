'use client';

import {useEffect, useRef, useState, type KeyboardEvent} from 'react';
import {format} from 'date-fns';
import {CalendarDays, Check, ChevronDown, Clock3} from 'lucide-react';
import * as Popover from '@radix-ui/react-popover';
import {DayPicker} from 'react-day-picker';
import {toLocalInput} from '@/lib/timezone';

const hours = Array.from({length: 24}, (_, hour) => String(hour).padStart(2, '0'));
const minutes = Array.from({length: 60}, (_, minute) => String(minute).padStart(2, '0'));

function calendarDate(value: string) {
  if (!value) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

function dateValue(value: Date) {
  return format(value, 'yyyy-MM-dd');
}

export function DateTimeField({name, label, value = '', timezone, required = false, dateOnly = false}: {name: string; label: string; value?: string; timezone: string; required?: boolean; dateOnly?: boolean}) {
  const [initialDate, initialTime = ''] = value.split('T');
  const [initialHour = '', initialMinute = ''] = initialTime.split(':');
  const [date, setDate] = useState(initialDate);
  const [hour, setHour] = useState(initialHour);
  const [minute, setMinute] = useState(initialMinute);
  const [dateOpen, setDateOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | undefined>();
  const dateInput = useRef<HTMLInputElement>(null);
  const timeInput = useRef<HTMLInputElement>(null);
  const hourList = useRef<HTMLDivElement>(null);
  const minuteList = useRef<HTMLDivElement>(null);
  const selectedDate = calendarDate(date);
  const timeRequired = required || Boolean(date || hour || minute);
  const time = hour && minute ? `${hour}:${minute}` : '';

  useEffect(() => {
    setPortalContainer(dateInput.current?.closest<HTMLElement>('.app-shell') ?? document.body);
  }, []);

  useEffect(() => {
    if (!timeOpen) return;
    const frame = requestAnimationFrame(() => {
      for (const list of [hourList.current, minuteList.current]) {
        const selected = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
        if (list && selected) list.scrollTop = selected.offsetTop - list.offsetTop - list.clientHeight / 2 + selected.clientHeight / 2;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [timeOpen, hour, minute]);

  function handlePickerKey(event: KeyboardEvent<HTMLInputElement>, open: () => void) {
    if (['Enter', ' ', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      open();
    } else if (!['Tab', 'Shift', 'Escape'].includes(event.key)) {
      event.preventDefault();
    }
  }

  function clear() {
    setDate('');
    setHour('');
    setMinute('');
    setDateOpen(false);
    setTimeOpen(false);
  }

  return <div className="field date-time-field">
    <label htmlFor={`${name}-date`}>{label}</label>
    <div className={`date-time-inputs ${dateOnly ? 'date-only' : ''}`}>
      <Popover.Root open={dateOpen} onOpenChange={setDateOpen}>
        <Popover.Anchor asChild>
          <span className="date-time-control">
            <CalendarDays aria-hidden="true" />
            <input
              id={`${name}-date`}
              ref={dateInput}
              className="input"
              type="text"
              inputMode="none"
              autoComplete="off"
              role="combobox"
              aria-label={`${label} date picker`}
              aria-haspopup="dialog"
              aria-expanded={dateOpen}
              aria-controls={`${name}-calendar-popover`}
              placeholder="Pick a date"
              value={selectedDate ? format(selectedDate, 'MMM d, yyyy') : ''}
              onClick={() => setDateOpen(true)}
              onKeyDown={event => handlePickerKey(event, () => setDateOpen(true))}
              onBeforeInput={event => event.preventDefault()}
              onPaste={event => event.preventDefault()}
              onChange={() => {}}
              required={timeRequired}
            />
            <ChevronDown aria-hidden="true" />
          </span>
        </Popover.Anchor>
        <Popover.Portal container={portalContainer}>
          <Popover.Content id={`${name}-calendar-popover`} className="date-time-popover date-time-date-popover" align="start" sideOffset={7} collisionPadding={12} onCloseAutoFocus={event => {event.preventDefault(); dateInput.current?.focus();}}>
            <DayPicker
              className="date-time-calendar"
              mode="single"
              selected={selectedDate}
              defaultMonth={selectedDate}
              captionLayout="dropdown"
              startMonth={new Date(1970, 0)}
              endMonth={new Date(2100, 11)}
              showOutsideDays
              onSelect={selected => {if (selected) {setDate(dateValue(selected)); setDateOpen(false);}}}
            />
            <div className="date-time-popover-actions">
              <button type="button" onClick={() => {setDate(toLocalInput(new Date().toISOString(), timezone).split('T')[0]); setDateOpen(false);}}>Today</button>
              {!required && <button type="button" onClick={clear}>Clear</button>}
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>

      {!dateOnly && <Popover.Root open={timeOpen} onOpenChange={setTimeOpen}>
        <Popover.Anchor asChild>
          <span className="date-time-control">
            <Clock3 aria-hidden="true" />
            <input
              ref={timeInput}
              className="input"
              type="text"
              inputMode="none"
              autoComplete="off"
              role="combobox"
              aria-label={`${label} time picker`}
              aria-haspopup="dialog"
              aria-expanded={timeOpen}
              aria-controls={`${name}-time-popover`}
              placeholder="Time"
              value={time}
              onClick={() => setTimeOpen(true)}
              onKeyDown={event => handlePickerKey(event, () => setTimeOpen(true))}
              onBeforeInput={event => event.preventDefault()}
              onPaste={event => event.preventDefault()}
              onChange={() => {}}
              required={timeRequired}
            />
            <ChevronDown aria-hidden="true" />
          </span>
        </Popover.Anchor>
        <Popover.Portal container={portalContainer}>
          <Popover.Content id={`${name}-time-popover`} className="date-time-popover date-time-time-popover" align="start" sideOffset={7} collisionPadding={12} onCloseAutoFocus={event => {event.preventDefault(); timeInput.current?.focus();}}>
            <div className="date-time-popover-heading">Select time <span>24-hour</span></div>
            <div className="date-time-time-columns">
              <div className="date-time-time-column"><span>Hour</span><div ref={hourList} className="date-time-time-list" role="group" aria-label="Hour">
                {hours.map(item => <button key={item} type="button" aria-pressed={hour === item} onClick={() => setHour(item)}>{item}{hour === item && <Check aria-hidden="true" />}</button>)}
              </div></div>
              <div className="date-time-time-column"><span>Minute</span><div ref={minuteList} className="date-time-time-list" role="group" aria-label="Minute">
                {minutes.map(item => <button key={item} type="button" aria-pressed={minute === item} onClick={() => setMinute(item)}>{item}{minute === item && <Check aria-hidden="true" />}</button>)}
              </div></div>
            </div>
            <div className="date-time-popover-actions">
              <button type="button" onClick={() => {const [today, now] = toLocalInput(new Date().toISOString(), timezone).split('T'); setDate(current => current || today); setHour(now.slice(0, 2)); setMinute(now.slice(3, 5)); setTimeOpen(false);}}>Now</button>
              {!required && <button type="button" onClick={clear}>Clear</button>}
              <button type="button" className="date-time-done" disabled={!time} onClick={() => setTimeOpen(false)}>Done</button>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>}
    </div>
    {!dateOnly && <small className="date-time-hint">{timezone}</small>}
    <input type="hidden" name={name} value={dateOnly ? date : date && time ? `${date}T${time}` : ''} />
  </div>;
}
