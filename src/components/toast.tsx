'use client';
import {useEffect,useState} from 'react';import {useSearchParams} from 'next/navigation';import {CheckCircle2} from 'lucide-react';
export function Toast(){const params=useSearchParams(),message=params.get('message'),[visible,setVisible]=useState(!!message);useEffect(()=>{if(!message)return;const show=setTimeout(()=>setVisible(true),0),hide=setTimeout(()=>setVisible(false),4500);return()=>{clearTimeout(show);clearTimeout(hide)}},[message]);return visible&&message?<div className="toast" role="status"><CheckCircle2 size={17}/>{message}</div>:null;}
