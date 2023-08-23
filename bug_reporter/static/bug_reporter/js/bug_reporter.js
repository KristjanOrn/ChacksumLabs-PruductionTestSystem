$(document).ready(function() {
  $('.ui.accordion').accordion();

  $('#submit_report_btn').on('click', async function(){
    let title = $("[name='title']").val();
    let report = $("[name='report']").val();
    let missing_data = false;
     if(title === ""){
      document.getElementById("nameWarning").style.display = "inline";
      missing_data = true;
    }
    console.log(report)
    if(report === ""){
      document.getElementById("reportWarning").style.display = "inline";
      missing_data = true;
    }
    if(!missing_data){
      await save_bug_report(title, report);
    }
  });

  async function save_bug_report(title, report){
    return new Promise((resolve)=>{
        var formdata = new FormData();
        formdata.append("title", title);
        formdata.append("report", report);
        $.ajax({
            url: 'api/save_bug_report',
            type: 'POST',
            data: formdata,
            headers: {
                'X-CSRFToken': csrfToken
            },
            contentType: false,
            cache: false,
            processData: false,
            success:(d) => {
                if (d == "ok") {
                  show_notification("Bug report successfully sent","");
                  reloada_after_delay(2);
                }else if(d = "error"){
                  show_error("Error","Unable to save bug report"); 
                }
            }
        });
    });
  }
  
  function reloada_after_delay(delay) {
    setTimeout(function() {
        location.reload();
    }, delay*1000); // 5000 milliseconds = 5 seconds
  }

  function show_notification(label,msg){
    $.uiAlert({
      textHead: label, // header
      text: msg, // Text
      bgcolor: '#41B43C', // background-color
      textcolor: '#fff', // color
      position: 'bottom-right',// position . top And bottom ||  left / center / right
      icon: 'checkmark box', // icon in semantic-UI
      time: 3, // time
    });
  }
  function show_error(label,msg){
    $.uiAlert({
      textHead: label, // header
      text: msg, // Text
      bgcolor: '#d62215', // background-color
      textcolor: '#fff', // color
      position: 'bottom-right',// position . top And bottom ||  left / center / right
      icon: 'exclamation triangle', // icon in semantic-UI
      time: 3, // time
    });
  }
});