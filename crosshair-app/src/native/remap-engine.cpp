#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <atomic>
#include <iostream>
#include <map>
#include <mutex>
#include <sstream>
#include <string>
#include <thread>
#include <utility>
struct InputSpec { char type; DWORD code; };
using SourceKey = std::pair<char, DWORD>;
static HHOOK g_keyboard=nullptr, g_mouse=nullptr;
static std::mutex g_mutex;
static std::map<SourceKey,InputSpec> g_mappings, g_pressed;
static std::map<SourceKey,unsigned> g_targetCounts;
static std::atomic<bool> g_enabled{true};
static DWORD g_hookThread=0;
static bool sameInput(const SourceKey& s,const InputSpec& t){return s.first==t.type&&s.second==t.code;}
static void sendTarget(const InputSpec& t,bool down){
 INPUT i{};
 if(t.type=='K'){i.type=INPUT_KEYBOARD;i.ki.wVk=static_cast<WORD>(t.code);i.ki.dwFlags=down?0:KEYEVENTF_KEYUP;}
 else if(t.type=='M'){i.type=INPUT_MOUSE;switch(t.code){
 case 1:i.mi.dwFlags=down?MOUSEEVENTF_LEFTDOWN:MOUSEEVENTF_LEFTUP;break;
 case 2:i.mi.dwFlags=down?MOUSEEVENTF_RIGHTDOWN:MOUSEEVENTF_RIGHTUP;break;
 case 3:i.mi.dwFlags=down?MOUSEEVENTF_MIDDLEDOWN:MOUSEEVENTF_MIDDLEUP;break;
 case 4:case 5:i.mi.dwFlags=down?MOUSEEVENTF_XDOWN:MOUSEEVENTF_XUP;i.mi.mouseData=t.code==4?XBUTTON1:XBUTTON2;break;
 default:return;}}
 else return;
 SendInput(1,&i,sizeof(INPUT));
}
static void releasePressed(){
 std::map<SourceKey,unsigned> held;
 {std::lock_guard<std::mutex> lock(g_mutex);held.swap(g_targetCounts);g_pressed.clear();}
 for(const auto& e:held)if(e.second)sendTarget({e.first.first,e.first.second},false);
}
static bool remap(const SourceKey& s,bool down){
 if(!g_enabled.load())return false;
 InputSpec t{};bool emit=false;
 {std::lock_guard<std::mutex> lock(g_mutex);
  if(down){
   auto it=g_mappings.find(s);if(it==g_mappings.end()||sameInput(s,it->second))return false;
   if(g_pressed.find(s)!=g_pressed.end())return true;
   t=it->second;g_pressed[s]=t;
   SourceKey target{t.type,t.code};auto& count=g_targetCounts[target];emit=(count==0);++count;
  }else{
   auto it=g_pressed.find(s);if(it==g_pressed.end())return false;
   t=it->second;g_pressed.erase(it);
   SourceKey target{t.type,t.code};auto count=g_targetCounts.find(target);
   if(count!=g_targetCounts.end()){if(--count->second==0){g_targetCounts.erase(count);emit=true;}}
  }
 }
 if(emit)sendTarget(t,down);return true;
}
static LRESULT CALLBACK keyboardProc(int code,WPARAM msg,LPARAM data){
 if(code==HC_ACTION&&data){const auto* e=reinterpret_cast<KBDLLHOOKSTRUCT*>(data);
  if(!(e->flags&LLKHF_INJECTED)){bool down=msg==WM_KEYDOWN||msg==WM_SYSKEYDOWN;bool up=msg==WM_KEYUP||msg==WM_SYSKEYUP;
   if((down||up)&&remap({'K',e->vkCode},down))return 1;}}
 return CallNextHookEx(g_keyboard,code,msg,data);
}
static bool mouseMessage(WPARAM msg,DWORD& b,bool& down){
 switch(msg){case WM_LBUTTONDOWN:b=1;down=true;return true;case WM_LBUTTONUP:b=1;down=false;return true;
 case WM_RBUTTONDOWN:b=2;down=true;return true;case WM_RBUTTONUP:b=2;down=false;return true;
 case WM_MBUTTONDOWN:b=3;down=true;return true;case WM_MBUTTONUP:b=3;down=false;return true;
 case WM_XBUTTONDOWN:b=4;down=true;return true;case WM_XBUTTONUP:b=4;down=false;return true;default:return false;}
}
static LRESULT CALLBACK mouseProc(int code,WPARAM msg,LPARAM data){
 if(code==HC_ACTION&&data){const auto* e=reinterpret_cast<MSLLHOOKSTRUCT*>(data);
  if(!(e->flags&LLMHF_INJECTED)){DWORD b=0;bool down=false;if(mouseMessage(msg,b,down)){
   if(HIWORD(e->mouseData)==XBUTTON2&&b==4)b=5;if(remap({'M',b},down))return 1;}}}
 return CallNextHookEx(g_mouse,code,msg,data);
}
static void commandLoop(){std::string line;while(std::getline(std::cin,line)){std::istringstream in(line);std::string cmd;in>>cmd;
 if(cmd=="MAP"){char st=0,tt=0;unsigned long sc=0,tc=0;
  if(in>>st>>sc>>tt>>tc&&(st=='K'||st=='M')&&(tt=='K'||tt=='M')&&
   ((st=='K'&&sc>0&&sc<=255)||(st=='M'&&sc>=1&&sc<=5))&&
   ((tt=='K'&&tc>0&&tc<=255)||(tt=='M'&&tc>=1&&tc<=5))){
   std::lock_guard<std::mutex> lock(g_mutex);g_mappings[{st,static_cast<DWORD>(sc)}]={tt,static_cast<DWORD>(tc)};}}
 else if(cmd=="CLEAR"){releasePressed();std::lock_guard<std::mutex> lock(g_mutex);g_mappings.clear();}
 else if(cmd=="ENABLE"){int v=0;if(in>>v){g_enabled.store(v!=0);if(v==0)releasePressed();}}
 else if(cmd=="QUIT"){PostThreadMessageW(g_hookThread,WM_QUIT,0,0);return;}}
 PostThreadMessageW(g_hookThread,WM_QUIT,0,0);
}
int main(){g_hookThread=GetCurrentThreadId();
 g_keyboard=SetWindowsHookExW(WH_KEYBOARD_LL,keyboardProc,GetModuleHandleW(nullptr),0);
 g_mouse=SetWindowsHookExW(WH_MOUSE_LL,mouseProc,GetModuleHandleW(nullptr),0);
 if(!g_keyboard||!g_mouse){std::cerr<<"HOOK_INSTALL_FAILED "<<GetLastError()<<std::endl;if(g_keyboard)UnhookWindowsHookEx(g_keyboard);if(g_mouse)UnhookWindowsHookEx(g_mouse);return 2;}
 std::cout<<"READY"<<std::endl;MSG msg{};PeekMessageW(&msg,nullptr,WM_USER,WM_USER,PM_NOREMOVE);std::thread reader(commandLoop);
 while(GetMessageW(&msg,nullptr,0,0)>0){TranslateMessage(&msg);DispatchMessageW(&msg);}
 g_enabled.store(false);releasePressed();
 if(g_keyboard)UnhookWindowsHookEx(g_keyboard);if(g_mouse)UnhookWindowsHookEx(g_mouse);if(reader.joinable())reader.join();return 0;
}