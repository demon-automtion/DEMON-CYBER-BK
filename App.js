import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert, BackHandler, KeyboardAvoidingView, Linking, Platform, Pressable,
  ScrollView, StatusBar, StyleSheet, Text, TextInput, View
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech';
import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import * as SecureStore from 'expo-secure-store';
import {StatusBar as ExpoStatusBar} from 'expo-status-bar';

const C = {bg:'#080910', panel:'#111421', panel2:'#171c2d', line:'#292f43', red:'#ff3155', cyan:'#43d9f5', white:'#f3f5ff', muted:'#9ba4ba', green:'#63e6a5', amber:'#ffc56b'};
const STORE='demon.cyberbk.v1';
const missions=[
  ['STUDY','📚','Study assistant'],['GAMING','🎮','Gaming companion'],['WORK','💼','Work mode'],
  ['FOCUS','🎯','Focus session'],['RESEARCH','🔎','Research workspace'],['CODING','⌘','Coding assistant'],
  ['NIGHT','🌙','Quiet night mode'],['MORNING','☀️','Morning briefing']
];
const quick=[
  ['Time','time'],['Date','date'],['Study plan','study'],['Focus tip','focus'],
  ['Explain Python','python'],['Pharmacy help','pharmacy'],['Cyber safety','cyber']
];
const starter=[
  {id:'welcome',role:'demon',text:'DEMON MODE ON. Systems online. Good to have you back, Sir. Awaiting your command.',time:Date.now()}
];
const stamp=()=>new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
function localAnswer(q, mission) {
  const s=q.toLowerCase();
  if (/\b(hi|hello|hey|namaste)\b/.test(s)) return 'Hello. DEMON systems are online. Tell me what you want to work on.';
  if (s.includes('time')) return `The current device time is ${new Date().toLocaleTimeString()}.`;
  if (s.includes('date') || s.includes('today')) return `Today is ${new Date().toLocaleDateString(undefined,{weekday:'long',year:'numeric',month:'long',day:'numeric'})}.`;
  if (s.includes('pharmacy') || s.includes('pharmacognosy') || s.includes('bp105')) return 'Pharmacy Study Mode: Send a topic or your notes. I can organize definitions, key points, examples and revision questions. For medical decisions, verify with your teacher or a qualified professional.';
  if (s.includes('python')) return 'Python is a high-level, interpreted, general-purpose programming language. It is known for readable syntax and is used in automation, data analysis, web development and scientific computing.';
  if (s.includes('study')) return 'Study plan: 1) Choose one small topic. 2) Read for 25 minutes. 3) Close the notes and recall the main points. 4) Take a 5-minute break. 5) Revise mistakes.';
  if (s.includes('focus')) return 'Focus protocol: silence non-essential notifications, choose one task, set a 25-minute timer, and write down distractions to handle later.';
  if (s.includes('cyber') || s.includes('security')) return 'Cyber safety: use unique passwords, enable two-factor authentication, keep apps updated, check website spelling, and never share OTPs or recovery codes.';
  if (s.includes('help') || s.includes('what can')) return 'I can chat, save notes and tasks, switch missions, speak replies, open supported apps, inspect selected document metadata, and connect to an AI endpoint you configure.';
  return `I received: “${q}”. I am currently in local mode${mission ? ` (${mission})` : ''}. For intelligent answers, connect a compatible AI endpoint in Settings. I will not pretend that an online AI service is connected when it is not.`;
}
export default function App(){
  const [tab,setTab]=useState('HOME');
  const [mission,setMission]=useState('STUDY');
  const [messages,setMessages]=useState(starter);
  const [input,setInput]=useState('');
  const [notes,setNotes]=useState([]);
  const [tasks,setTasks]=useState([]);
  const [noteText,setNoteText]=useState('');
  const [taskText,setTaskText]=useState('');
  const [voiceOn,setVoiceOn]=useState(true);
  const [voiceRate,setVoiceRate]=useState('0.88');
  const [voicePitch,setVoicePitch]=useState('0.82');
  const [aiUrl,setAiUrl]=useState('');
  const [aiModel,setAiModel]=useState('gpt-4o-mini');
  const [apiKey,setApiKey]=useState('');
  const [busy,setBusy]=useState(false);
  const [docs,setDocs]=useState([]);
  const scroll=useRef(null);

  useEffect(()=>{(async()=>{
    try{
      const raw=await AsyncStorage.getItem(STORE);
      if(raw){const d=JSON.parse(raw);setMessages(d.messages?.length?d.messages:starter);setNotes(d.notes||[]);setTasks(d.tasks||[]);setMission(d.mission||'STUDY');setVoiceOn(d.voiceOn!==false);setVoiceRate(String(d.voiceRate??'0.88'));setVoicePitch(String(d.voicePitch??'0.82'));setAiUrl(d.aiUrl||'');setAiModel(d.aiModel||'gpt-4o-mini');}
      const key=await SecureStore.getItemAsync('demon.api.key'); if(key)setApiKey(key);
    }catch(e){}
  })();},[]);
  useEffect(()=>{AsyncStorage.setItem(STORE,JSON.stringify({messages,notes,tasks,mission,voiceOn,voiceRate,voicePitch,aiUrl,aiModel})).catch(()=>{});},[messages,notes,tasks,mission,voiceOn,voiceRate,voicePitch,aiUrl,aiModel]);
  useEffect(()=>{const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(tab!=='HOME'){setTab('HOME');return true;}return false;});return()=>sub.remove();},[tab]);

  const speak=(text)=>{if(!voiceOn)return;Speech.stop();Speech.speak(text,{language:'en-IN',rate:Math.max(.5,Math.min(1.2,Number(voiceRate)||.88)),pitch:Math.max(.5,Math.min(1.5,Number(voicePitch)||.82))});};
  const ask=async()=>{
    const q=input.trim(); if(!q||busy)return;setInput('');
    const user={id:String(Date.now()),role:'user',text:q,time:Date.now()};
    setMessages(m=>[...m,user]);setBusy(true);
    let answer='';
    try{
      if(aiUrl.trim() && apiKey.trim()){
        const endpoint=aiUrl.trim();
        const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${apiKey.trim()}`},body:JSON.stringify({model:aiModel,messages:[...messages.slice(-12).map(x=>({role:x.role==='user'?'user':'assistant',content:x.text})),{role:'user',content:q}],temperature:.7})});
        if(!res.ok)throw new Error(`AI server returned ${res.status}`);
        const data=await res.json();answer=data.choices?.[0]?.message?.content||data.output_text||data.response||'The AI endpoint returned no readable text.';
      } else answer=localAnswer(q,mission);
    }catch(e){answer=`AI connection failed: ${e.message}. Check the endpoint, API key and internet connection. Local mode is still available.`;}
    const reply={id:String(Date.now()+1),role:'demon',text:answer,time:Date.now()};
    setMessages(m=>[...m,reply]);setBusy(false);speak(answer);
  };
  const addNote=()=>{const v=noteText.trim();if(!v)return;setNotes(n=>[{id:String(Date.now()),text:v,created:new Date().toISOString()},...n]);setNoteText('');};
  const addTask=()=>{const v=taskText.trim();if(!v)return;setTasks(t=>[{id:String(Date.now()),text:v,done:false},...t]);setTaskText('');};
  const pickDoc=async()=>{try{const r=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true,multiple:true});if(!r.canceled){setDocs(d=>[...r.assets.map(a=>({name:a.name,size:a.size||0,mimeType:a.mimeType||'Unknown'})),...d]);Alert.alert('Documents selected','File names and metadata are available. Full document AI reading is not enabled in this build.');}}catch(e){Alert.alert('Picker error',String(e));}};
  const openApp=async(name,url)=>{try{await Linking.openURL(url);}catch(e){Alert.alert('Unable to open',`This app or link may not be available on your device: ${name}`);}};
  const copy=async(t)=>{await Clipboard.setStringAsync(t);Alert.alert('Copied','Text copied to clipboard.');};
  const clearChat=()=>Alert.alert('Clear conversation?','This will remove saved chat history.',[{text:'Cancel',style:'cancel'},{text:'Clear',style:'destructive',onPress:()=>setMessages(starter)}]);
  const Header=()=> <View style={s.header}><View><Text style={s.brand}>DEMON<Text style={{color:C.red}}> // </Text>CYBER BK</Text><Text style={s.subbrand}>PERSONAL AI COMMAND CENTER</Text></View><View style={s.online}><View style={s.dot}/><Text style={s.onlineText}>SYSTEM READY</Text></View></View>;
  const Nav=()=> <View style={s.nav}>{[['HOME','⌂'],['MISSIONS','◈'],['NOTES','▤'],['TOOLS','⌘'],['SETTINGS','⚙']].map(([v,ic])=><Pressable key={v} onPress={()=>setTab(v)} style={[s.navItem,tab===v&&s.navActive]}><Text style={[s.navIcon,tab===v&&{color:C.red}]}>{ic}</Text><Text style={[s.navText,tab===v&&{color:C.white}]}>{v}</Text></Pressable>)}</View>;
  const Panel=({title,children,extra})=><View style={s.panel}><View style={s.panelHead}><Text style={s.panelTitle}>{title}</Text>{extra}</View>{children}</View>;
  const Button=({title,onPress,secondary=false})=><Pressable onPress={onPress} style={[s.button,secondary&&s.buttonSecondary]}><Text style={[s.buttonText,secondary&&{color:C.cyan}]}>{title}</Text></Pressable>;
  return <View style={s.root}><StatusBar barStyle="light-content" backgroundColor={C.bg}/><ExpoStatusBar style="light"/>
    <Header/>
    <View style={s.status}><Text style={s.statusText}>MODE: {mission}  •  {aiUrl&&apiKey?'AI CONNECTED':'LOCAL ENGINE'}  •  ANDROID</Text></View>
    {tab==='HOME'&&<KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
      <ScrollView contentContainerStyle={s.content} ref={scroll}>
        <View style={s.hero}><Text style={s.eyebrow}>CYBER BK / AUTONOMOUS INTERFACE</Text><Text style={s.heroTitle}>DEMON CORE</Text><Text style={s.heroDesc}>Your command. Your control.</Text><View style={s.core}><View style={s.coreInner}><Text style={s.coreText}>D</Text></View></View><Text style={s.coreCaption}>LOCAL SYSTEM ONLINE</Text></View>
        <View style={s.metrics}><View style={s.metric}><Text style={s.metricValue}>{messages.length}</Text><Text style={s.metricLabel}>MESSAGES</Text></View><View style={s.metric}><Text style={s.metricValue}>{notes.length}</Text><Text style={s.metricLabel}>NOTES</Text></View><View style={s.metric}><Text style={s.metricValue}>{tasks.filter(t=>!t.done).length}</Text><Text style={s.metricLabel}>OPEN TASKS</Text></View></View>
        <Panel title="QUICK COMMANDS"><View style={s.quickGrid}>{quick.map(([label,key])=><Pressable key={key} style={s.quick} onPress={()=>{setInput(key==='time'?'What time is it?':key==='date'?'What is today’s date?':key==='study'?'Give me a study plan':key==='focus'?'Give me a focus tip':key==='python'?'Explain Python':key==='pharmacy'?'Help me with Pharmacy study':'Give me cyber safety tips');}}><Text style={s.quickText}>{label} ↗</Text></Pressable>)}</View></Panel>
        <Panel title="COMMAND CHAT" extra={<Pressable onPress={clearChat}><Text style={s.link}>CLEAR</Text></Pressable>}>
          {messages.slice(-8).map(m=><View key={m.id} style={[s.bubble,m.role==='user'?s.userBubble:s.aiBubble]}><Text style={s.bubbleLabel}>{m.role==='user'?'YOU':'DEMON'}  •  {new Date(m.time).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</Text><Text style={s.bubbleText}>{m.text}</Text>{m.role==='demon'&&<Pressable onPress={()=>speak(m.text)}><Text style={s.link}>▶ SPEAK</Text></Pressable>}</View>)}
          {busy&&<Text style={s.muted}>DEMON is processing...</Text>}
          <View style={s.inputRow}><TextInput value={input} onChangeText={setInput} placeholder="Type your command..." placeholderTextColor={C.muted} style={s.input} multiline/><Pressable onPress={ask} style={s.send}><Text style={s.sendText}>➤</Text></Pressable></View>
          <Text style={s.tiny}>Voice output uses voices installed on your Android device. Speech input/wake word is not enabled in this build.</Text>
        </Panel>
      </ScrollView>
    </KeyboardAvoidingView>}
    {tab==='MISSIONS'&&<ScrollView contentContainerStyle={s.content}><Text style={s.sectionTitle}>MISSION CONTROL</Text><Text style={s.muted}>Choose the assistant's response context.</Text>{missions.map(([name,emoji,desc])=><Pressable key={name} onPress={()=>{setMission(name);Alert.alert('Mission activated',`${name} mode is now active.`);}} style={[s.mission,mission===name&&s.missionActive]}><Text style={s.missionEmoji}>{emoji}</Text><View style={{flex:1}}><Text style={s.missionName}>{name}</Text><Text style={s.muted}>{desc}</Text></View><Text style={{color:mission===name?C.green:C.muted}}>{mission===name?'ACTIVE':'SELECT'}</Text></Pressable>)}</ScrollView>}
    {tab==='NOTES'&&<ScrollView contentContainerStyle={s.content}><Text style={s.sectionTitle}>NOTES & TASKS</Text><Panel title="QUICK NOTE"><TextInput value={noteText} onChangeText={setNoteText} placeholder="Write a note..." placeholderTextColor={C.muted} multiline style={s.textarea}/><Button title="SAVE NOTE" onPress={addNote}/></Panel><Panel title="SAVED NOTES">{notes.length===0?<Text style={s.muted}>No notes saved yet.</Text>:notes.map(n=><View key={n.id} style={s.listItem}><Text style={s.listText}>{n.text}</Text><Pressable onPress={()=>setNotes(x=>x.filter(y=>y.id!==n.id))}><Text style={s.delete}>DELETE</Text></Pressable></View>)}</Panel><Panel title="TASK MANAGER"><TextInput value={taskText} onChangeText={setTaskText} placeholder="Add a task..." placeholderTextColor={C.muted} style={s.input}/><Button title="ADD TASK" onPress={addTask}/>{tasks.map(t=><Pressable key={t.id} onPress={()=>setTasks(x=>x.map(y=>y.id===t.id?{...y,done:!y.done}:y))} style={s.listItem}><Text style={[s.listText,t.done&&{textDecorationLine:'line-through',color:C.muted}]}>{t.done?'☑':'□'}  {t.text}</Text><Text style={s.muted}>{t.done?'DONE':'OPEN'}</Text></Pressable>)}</Panel></ScrollView>}
    {tab==='TOOLS'&&<ScrollView contentContainerStyle={s.content}><Text style={s.sectionTitle}>DEVICE & WORKSPACE TOOLS</Text><Panel title="APP SHORTCUTS"><View style={s.quickGrid}><Pressable style={s.quick} onPress={()=>openApp('YouTube','https://www.youtube.com')}><Text style={s.quickText}>▶ YouTube</Text></Pressable><Pressable style={s.quick} onPress={()=>openApp('WhatsApp','https://wa.me/')}><Text style={s.quickText}>◉ WhatsApp</Text></Pressable><Pressable style={s.quick} onPress={()=>openApp('Chrome','https://www.google.com')}><Text style={s.quickText}>◎ Browser</Text></Pressable><Pressable style={s.quick} onPress={()=>openApp('Camera','camera:')}><Text style={s.quickText}>▣ Camera*</Text></Pressable></View><Text style={s.tiny}>*Camera shortcut may not work on all Android devices.</Text></Panel><Panel title="DOCUMENT PICKER"><Button title="SELECT DOCUMENTS" onPress={pickDoc}/>{docs.map((d,i)=><View key={i} style={s.listItem}><Text style={s.listText}>{d.name}</Text><Text style={s.muted}>{d.size?`${Math.round(d.size/1024)} KB`:d.mimeType}</Text></View>)}<Text style={s.tiny}>This build lists selected files only; it does not yet extract PDF/Word content.</Text></Panel><Panel title="DEFENSIVE CYBER TOOLS"><Text style={s.listText}>• Password hygiene checklist</Text><Text style={s.listText}>• Suspicious URL awareness</Text><Text style={s.listText}>• Secure account practices</Text><Text style={s.tiny}>No offensive scanning, exploitation or unauthorized access features.</Text></Panel><Panel title="DEVICE STATUS"><Text style={s.listText}>Platform: {Platform.OS} {Platform.Version}</Text><Text style={s.listText}>App: DEMON CYBER BK 1.0.0</Text><Text style={s.listText}>Storage: local app storage</Text></Panel></ScrollView>}
    {tab==='SETTINGS'&&<ScrollView contentContainerStyle={s.content}><Text style={s.sectionTitle}>SYSTEM CONFIGURATION</Text><Panel title="VOICE OUTPUT"><Pressable onPress={()=>setVoiceOn(v=>!v)} style={s.listItem}><Text style={s.listText}>Voice responses</Text><Text style={{color:voiceOn?C.green:C.red}}>{voiceOn?'ON':'OFF'}</Text></Pressable><Text style={s.label}>Speech rate (0.5–1.2)</Text><TextInput value={voiceRate} onChangeText={setVoiceRate} keyboardType="decimal-pad" style={s.input}/><Text style={s.label}>Pitch (0.5–1.5; lower pitch is not guaranteed male voice)</Text><TextInput value={voicePitch} onChangeText={setVoicePitch} keyboardType="decimal-pad" style={s.input}/><Button title="TEST VOICE" onPress={()=>speak('DEMON mode on. Systems online. Good to have you back, Sir. Awaiting your command.')}/><Text style={s.tiny}>Actual voice gender and language depend on installed Android Text-to-Speech voices.</Text></Panel><Panel title="OPTIONAL AI CONNECTION"><Text style={s.tiny}>Use an OpenAI-compatible chat-completions endpoint. A key is stored in Android secure storage. Never paste a secret key into public source code.</Text><Text style={s.label}>Endpoint URL</Text><TextInput value={aiUrl} onChangeText={setAiUrl} placeholder="https://your-provider.example/v1/chat/completions" placeholderTextColor={C.muted} autoCapitalize="none" style={s.input}/><Text style={s.label}>Model</Text><TextInput value={aiModel} onChangeText={setAiModel} placeholder="Model name" placeholderTextColor={C.muted} style={s.input}/><Text style={s.label}>API key</Text><TextInput value={apiKey} onChangeText={setApiKey} placeholder="Enter your own API key" placeholderTextColor={C.muted} secureTextEntry style={s.input}/><Button title="SAVE AI SETTINGS" onPress={async()=>{try{if(apiKey)await SecureStore.setItemAsync('demon.api.key',apiKey);else await SecureStore.deleteItemAsync('demon.api.key');Alert.alert('Saved','AI settings saved on this device.');}catch(e){Alert.alert('Error',String(e));}}}/><Text style={s.tiny}>AI requests may incur provider charges. No AI service or API key is included.</Text></Panel><Panel title="DATA & PRIVACY"><Button title="EXPORT CHAT TEXT" secondary onPress={()=>copy(messages.map(m=>`${m.role.toUpperCase()}: ${m.text}`).join('\n\n'))}/><Button title="CLEAR ALL LOCAL DATA" secondary onPress={()=>Alert.alert('Clear all data?','This deletes local messages, notes and tasks.',[{text:'Cancel',style:'cancel'},{text:'Clear',style:'destructive',onPress:async()=>{setMessages(starter);setNotes([]);setTasks([]);await AsyncStorage.removeItem(STORE);}}])}/><Text style={s.tiny}>No hidden recording. No background microphone service. Data remains on this device except when you choose to send a prompt to your configured AI provider.</Text></Panel></ScrollView>}
    <Nav/>
  </View>;
}
const s=StyleSheet.create({
 root:{flex:1,backgroundColor:C.bg},header:{paddingTop:Platform.OS==='android'?12:48,paddingHorizontal:18,paddingBottom:12,backgroundColor:'#0d101a',borderBottomWidth:1,borderColor:C.line,flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
 brand:{color:C.white,fontSize:20,fontWeight:'900',letterSpacing:1.5},subbrand:{color:C.muted,fontSize:9,letterSpacing:2,marginTop:3},online:{flexDirection:'row',alignItems:'center',gap:6,borderWidth:1,borderColor:'#245445',padding:7,borderRadius:20},dot:{width:7,height:7,borderRadius:5,backgroundColor:C.green},onlineText:{fontSize:9,color:C.green,fontWeight:'800'},
 status:{paddingHorizontal:18,paddingVertical:8,backgroundColor:'#121522'},statusText:{color:C.cyan,fontSize:9,letterSpacing:1.1},content:{padding:15,paddingBottom:30,gap:14},
 hero:{backgroundColor:'#101525',borderRadius:18,borderWidth:1,borderColor:'#30374f',padding:18,alignItems:'center',overflow:'hidden'},eyebrow:{fontSize:9,color:C.cyan,letterSpacing:2,fontWeight:'800'},heroTitle:{fontSize:28,color:C.white,fontWeight:'900',letterSpacing:3,marginTop:8},heroDesc:{color:C.muted,fontSize:12},core:{width:130,height:130,borderRadius:70,borderWidth:2,borderColor:C.red,alignItems:'center',justifyContent:'center',marginTop:18,backgroundColor:'#17111e'},coreInner:{width:98,height:98,borderRadius:50,borderWidth:1,borderColor:C.cyan,alignItems:'center',justifyContent:'center',backgroundColor:'#0d1724'},coreText:{fontSize:56,fontWeight:'900',color:C.white,textShadowColor:C.red,textShadowRadius:16},coreCaption:{color:C.green,fontSize:9,letterSpacing:2,marginTop:12},
 metrics:{flexDirection:'row',gap:8},metric:{flex:1,backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:12,padding:12,alignItems:'center'},metricValue:{color:C.white,fontSize:20,fontWeight:'900'},metricLabel:{color:C.muted,fontSize:8,letterSpacing:1,marginTop:3},
 panel:{backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:14,padding:14,gap:10},panelHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},panelTitle:{color:C.cyan,fontSize:11,fontWeight:'900',letterSpacing:1.5},quickGrid:{flexDirection:'row',flexWrap:'wrap',gap:8},quick:{backgroundColor:C.panel2,borderWidth:1,borderColor:C.line,paddingVertical:11,paddingHorizontal:12,borderRadius:9,minWidth:'30%'},quickText:{color:C.white,fontSize:11,fontWeight:'700'},
 bubble:{padding:12,borderRadius:12,marginBottom:8,borderWidth:1},userBubble:{backgroundColor:'#1a2030',borderColor:'#39435e',marginLeft:22},aiBubble:{backgroundColor:'#151522',borderColor:'#54263a',marginRight:12},bubbleLabel:{color:C.cyan,fontSize:8,fontWeight:'900',letterSpacing:1,marginBottom:5},bubbleText:{color:C.white,fontSize:13,lineHeight:19},link:{color:C.red,fontSize:10,fontWeight:'900',marginTop:6},inputRow:{flexDirection:'row',alignItems:'flex-end',gap:8},input:{flex:1,minHeight:44,maxHeight:110,backgroundColor:'#0a0d16',borderWidth:1,borderColor:C.line,borderRadius:10,color:C.white,paddingHorizontal:12,paddingVertical:10,fontSize:13},send:{backgroundColor:C.red,width:46,height:46,borderRadius:11,alignItems:'center',justifyContent:'center'},sendText:{color:'white',fontSize:22,fontWeight:'900'},tiny:{color:C.muted,fontSize:9,lineHeight:14},muted:{color:C.muted,fontSize:11,lineHeight:17},
 nav:{flexDirection:'row',justifyContent:'space-around',paddingTop:9,paddingBottom:Platform.OS==='android'?10:22,backgroundColor:'#0d101a',borderTopWidth:1,borderColor:C.line},navItem:{alignItems:'center',gap:3,paddingHorizontal:7},navActive:{},navIcon:{fontSize:19,color:C.muted},navText:{fontSize:8,color:C.muted,fontWeight:'800',letterSpacing:.5},
 sectionTitle:{fontSize:21,color:C.white,fontWeight:'900',letterSpacing:1},mission:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:12,padding:14},missionActive:{borderColor:C.red,backgroundColor:'#1c1420'},missionEmoji:{fontSize:24},missionName:{color:C.white,fontWeight:'900',fontSize:13},
 textarea:{minHeight:85,textAlignVertical:'top',backgroundColor:'#0a0d16',borderWidth:1,borderColor:C.line,borderRadius:10,color:C.white,padding:12},button:{backgroundColor:C.red,borderRadius:9,padding:13,alignItems:'center',marginTop:4},buttonSecondary:{backgroundColor:'#101a27',borderWidth:1,borderColor:C.cyan},buttonText:{color:C.white,fontSize:11,fontWeight:'900',letterSpacing:1},
 listItem:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10,paddingVertical:10,borderBottomWidth:1,borderColor:C.line},listText:{color:C.white,fontSize:12,flex:1,lineHeight:18},delete:{color:C.red,fontSize:9,fontWeight:'900'},label:{color:C.muted,fontSize:10,marginTop:5}
});
