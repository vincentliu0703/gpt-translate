using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Speech.Synthesis;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
using System.Runtime.InteropServices;

class Tutor:Form {
 [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
 WebView2 v=new WebView2();
 SpeechSynthesizer speech;
 string root=AppDomain.CurrentDomain.BaseDirectory;
 string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"IELTSDictationCommunity","Profile");
 [STAThread] static void Main(){
  SetProcessDPIAware(); Application.EnableVisualStyles(); Application.Run(new Tutor());
 }
 public Tutor(){
  Text="雅思听写";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  BackColor=Color.FromArgb(248,247,252);
  StartPosition=FormStartPosition.CenterScreen;
  var screen=Screen.PrimaryScreen.WorkingArea;
  using(var g=CreateGraphics()){
   var s=g.DpiX/96f;
   MinimumSize=new Size(Math.Min(screen.Width,(int)(800*s)),Math.Min(screen.Height,(int)(610*s)));
   Size=new Size(Math.Min(screen.Width,(int)(1190*s)),Math.Min(screen.Height,(int)(825*s)));
  }
  v.Dock=DockStyle.Fill;Controls.Add(v);
  Shown+=Start;
  FormClosed+=delegate{if(speech!=null){speech.SpeakAsyncCancelAll();speech.Dispose();}};
 }
 async void Start(object sender,EventArgs evt){
  try{
   var opts=new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required");
   var environment=await CoreWebView2Environment.CreateAsync(null,profile,opts);
   await v.EnsureCoreWebView2Async(environment);
   var c=v.CoreWebView2;
   c.SetVirtualHostNameToFolderMapping("study.example",Path.Combine(root,"web"),CoreWebView2HostResourceAccessKind.Deny);
   c.Settings.AreDefaultContextMenusEnabled=false;c.Settings.IsStatusBarEnabled=false;
   c.Settings.IsZoomControlEnabled=false;
   c.NavigationStarting+=(o,e)=>{e.Cancel=!e.Uri.StartsWith("https://study.example/");};
   c.NewWindowRequested+=(o,e)=>{e.Handled=true;};
   c.WebMessageReceived+=OnMessage;
   c.Navigate("https://study.example/index.html");
   v.Focus();
  } catch(Exception ex){MessageBox.Show("无法打开练习窗口。请检查 Microsoft Edge WebView2 运行时。\n"+ex.Message);Close();}
 }
 void OnMessage(object sender,CoreWebView2WebMessageReceivedEventArgs e){
  var c=v.CoreWebView2;
  var p=e.TryGetWebMessageAsString().Split('|');
  try{
   if(speech!=null)speech.SpeakAsyncCancelAll();
   if(p[0]=="speak"){
    if(speech==null){
     speech=new SpeechSynthesizer();
     foreach(var voice in speech.GetInstalledVoices()){
      if(voice.Enabled && voice.VoiceInfo.Culture.TwoLetterISOLanguageName=="en"){
       speech.SelectVoice(voice.VoiceInfo.Name);break;
      }
     }
    }
    if(speech.Voice.Culture.TwoLetterISOLanguageName!="en")throw new InvalidOperationException();
    speech.Rate=int.Parse(p[2]);speech.SpeakAsync(p[3]);
   }
   if(p[0]=="clip"){
    int n=int.Parse(p[2]),start=int.Parse(p[3]),size=int.Parse(p[4])-start;
    if(size<1||size>1000000||start<0||n<1||n>22)throw new ArgumentException();
    using(var f=File.OpenRead(Path.Combine(root,"audio",n+".mp3"))){
     f.Position=start;
     var b=new byte[size];int i=0;
     while(i<size){int r=f.Read(b,i,size-i);if(r==0)throw new EndOfStreamException();i+=r;}
     c.PostWebMessageAsString(p[1]+"|"+Convert.ToBase64String(b));
    }
   }
  }catch(Exception){c.PostWebMessageAsString(p[1]+"|error");}
 }
}

