#include <napi.h>
#include <string>
#include <utility>
static int lastX=0, lastY=0;
#ifdef _WIN32
#include <windows.h>
#elif defined(__APPLE__)
#include <ApplicationServices/ApplicationServices.h>
#endif

static Napi::Value Move(const Napi::CallbackInfo& info) {
  Napi::Env env=info.Env();
  if(info.Length()<2||!info[0].IsNumber()||!info[1].IsNumber()) return Napi::Boolean::New(env,false);
  int x=(int)info[0].As<Napi::Number>().DoubleValue(), y=(int)info[1].As<Napi::Number>().DoubleValue();lastX=x;lastY=y;
#ifdef _WIN32
  return Napi::Boolean::New(env, SetCursorPos(x,y)!=0);
#elif defined(__APPLE__)
  CGEventRef e=CGEventCreateMouseEvent(NULL,kCGEventMouseMoved,CGPointMake(x,y),kCGMouseButtonLeft);
  if(!e)return Napi::Boolean::New(env,false);CGEventPost(kCGHIDEventTap,e);CFRelease(e);return Napi::Boolean::New(env,true);
#else
  Napi::Error::New(env,"Desktop input is not supported on this platform.").ThrowAsJavaScriptException();return env.Null();
#endif
}
static Napi::Value Button(const Napi::CallbackInfo& info) {
  Napi::Env env=info.Env();bool down=info.Length()>0&&info[0].ToBoolean().Value();
#ifdef _WIN32
  INPUT in={0};in.type=INPUT_MOUSE;in.mi.dwFlags=down?MOUSEEVENTF_LEFTDOWN:MOUSEEVENTF_LEFTUP;return Napi::Boolean::New(env,SendInput(1,&in,sizeof(INPUT))==1);
#elif defined(__APPLE__)
  CGEventType type=down?kCGEventLeftMouseDown:kCGEventLeftMouseUp;
  CGEventRef e=CGEventCreateMouseEvent(NULL,type,CGPointMake(lastX,lastY),kCGMouseButtonLeft);
  if(!e)return Napi::Boolean::New(env,false);CGEventPost(kCGHIDEventTap,e);CFRelease(e);return Napi::Boolean::New(env,true);
#else
  Napi::Error::New(env,"Desktop input is not supported on this platform.").ThrowAsJavaScriptException();return env.Null();
#endif
}
static Napi::Value Scroll(const Napi::CallbackInfo& info) {
  Napi::Env env=info.Env();int delta=info.Length()? (int)info[0].ToNumber().Int32Value():0;
#ifdef _WIN32
  INPUT in={0};in.type=INPUT_MOUSE;in.mi.dwFlags=MOUSEEVENTF_WHEEL;in.mi.mouseData=(DWORD)(delta*WHEEL_DELTA/120);return Napi::Boolean::New(env,SendInput(1,&in,sizeof(INPUT))==1);
#elif defined(__APPLE__)
  CGEventRef e=CGEventCreateScrollWheelEvent(NULL,kCGScrollEventUnitLine,1,delta);
  if(!e)return Napi::Boolean::New(env,false);CGEventPost(kCGHIDEventTap,e);CFRelease(e);return Napi::Boolean::New(env,true);
#else
  Napi::Error::New(env,"Desktop input is not supported on this platform.").ThrowAsJavaScriptException();return env.Null();
#endif
}
static Napi::Value Key(const Napi::CallbackInfo& info) {
  Napi::Env env=info.Env();if(!info.Length()||!info[0].IsString())return Napi::Boolean::New(env,false);
  std::string k=info[0].As<Napi::String>().Utf8Value();
#ifdef _WIN32
  WORD vk=0;
  if(k.size()==1&&k[0]>='A'&&k[0]<='Z')vk=(WORD)k[0];
  else if(k.size()==1&&k[0]>='0'&&k[0]<='9')vk=(WORD)k[0];
  else if(k=="ENTER")vk=VK_RETURN;else if(k=="TAB")vk=VK_TAB;else if(k=="ESC")vk=VK_ESCAPE;else if(k=="SPACE")vk=VK_SPACE;else if(k=="BACKSPACE")vk=VK_BACK;else if(k=="LEFT")vk=VK_LEFT;else if(k=="RIGHT")vk=VK_RIGHT;else if(k=="UP")vk=VK_UP;else if(k=="DOWN")vk=VK_DOWN;
  if(!vk)return Napi::Boolean::New(env,false);
  INPUT in[2]={};in[0].type=INPUT_KEYBOARD;in[0].ki.wVk=vk;in[1]=in[0];in[1].ki.dwFlags=KEYEVENTF_KEYUP;return Napi::Boolean::New(env,SendInput(2,in,sizeof(INPUT))==2);
#elif defined(__APPLE__)
  static const std::pair<const char*,CGKeyCode> keys[]={{"A",0},{"S",1},{"D",2},{"F",3},{"H",4},{"G",5},{"Z",6},{"X",7},{"C",8},{"V",9},{"B",11},{"Q",12},{"W",13},{"E",14},{"R",15},{"Y",16},{"T",17},{"O",31},{"U",32},{"I",34},{"P",35},{"L",37},{"J",38},{"K",40},{"N",45},{"M",46},{"ENTER",36},{"TAB",48},{"SPACE",49},{"BACKSPACE",51},{"ESC",53},{"LEFT",123},{"RIGHT",124},{"DOWN",125},{"UP",126}};
  CGKeyCode code=0;bool found=false;
  if(k.size()==1&&k[0]>='1'&&k[0]<='9'){const CGKeyCode nums[]={18,19,20,21,23,22,26,28,25};code=nums[k[0]-'1'];found=true;}
  else if(k=="0"){code=29;found=true;}
  else for(const auto& item:keys)if(k==item.first){code=item.second;found=true;break;}
  if(!found)return Napi::Boolean::New(env,false);
  CGEventRef down=CGEventCreateKeyboardEvent(NULL,code,true),up=CGEventCreateKeyboardEvent(NULL,code,false);
  if(!down||!up){if(down)CFRelease(down);if(up)CFRelease(up);return Napi::Boolean::New(env,false);}
  CGEventPost(kCGHIDEventTap,down);CGEventPost(kCGHIDEventTap,up);CFRelease(down);CFRelease(up);return Napi::Boolean::New(env,true);
#else
  Napi::Error::New(env,"Desktop input is not supported on this platform.").ThrowAsJavaScriptException();return env.Null();
#endif
}
static Napi::Value Accessibility(const Napi::CallbackInfo& info) {
#ifdef __APPLE__
 return Napi::Boolean::New(info.Env(), AXIsProcessTrusted());
#else
 return Napi::Boolean::New(info.Env(), true);
#endif
}
static Napi::Value RequestAccessibility(const Napi::CallbackInfo& info) {
#ifdef __APPLE__
 CFStringRef key= kAXTrustedCheckOptionPrompt; CFBooleanRef value=kCFBooleanTrue;
 CFDictionaryRef options=CFDictionaryCreate(kCFAllocatorDefault,(const void**)&key,(const void**)&value,1,&kCFTypeDictionaryKeyCallBacks,&kCFTypeDictionaryValueCallBacks);
 bool trusted=AXIsProcessTrustedWithOptions(options);CFRelease(options);return Napi::Boolean::New(info.Env(),trusted);
#else
 return Napi::Boolean::New(info.Env(), true);
#endif
}
static Napi::Object Init(Napi::Env env,Napi::Object exports){
 exports.Set("accessibility",Napi::Function::New(env,Accessibility));exports.Set("requestAccessibility",Napi::Function::New(env,RequestAccessibility));exports.Set("move",Napi::Function::New(env,Move));exports.Set("button",Napi::Function::New(env,Button));exports.Set("scroll",Napi::Function::New(env,Scroll));exports.Set("key",Napi::Function::New(env,Key));return exports;
}
NODE_API_MODULE(desktop_control,Init)
