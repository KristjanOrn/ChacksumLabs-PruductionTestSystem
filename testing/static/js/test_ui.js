import Serial from './test_serial.js';
import TestRunner from './test_runner.js'

$(document).ready(function(){
  
  
  const serial = new Serial();
  let tester;

  if('serial' in navigator){
    console.log("Serial supported");
  }else{
    console.log("Serial NOT supported");
  }


  $("#connect_button").on('click', async function(){

    if(!await serial.get_status()){
      if(await serial.connect()){
        $("#connect_button").text("Disconnect");
        $("#connect_button").removeClass("green").addClass("red");
        $("#connection_status").text("Connected");
        show_notification("Connected","");
      }else{
        show_worning(
          'Problem opening serial port',
          'Make sure a serial device is connected and you are connecting to the corect device', 
        );
      }
    }else{
      if(await serial.disconnect()){
        $("#connect_button").text("Connect");
        $("#connect_button").removeClass("red").addClass("green");
        $("#connection_status").text("Disconnected");
        show_notification("Disconnected")
      }else{
        show_worning(
          'Problem closing serial port',
          '', 
        );
      }
    }
  });

  async function get_config(device_type){
    return new Promise((resolve, reject)=>{
      $.ajax({
          dataType: "json",
          url: "api/config/" + device_type,
          success: function(data) {
            resolve(data);
          }
      });
    });  
  }

  function show_worning(label, msg){
    $.uiAlert({
      textHead: label, // header
      text: msg, // Text
      bgcolor: '#F2711C', // background-color
      textcolor: '#fff', // color
      position: 'bottom-right',// position . top And bottom ||  left / center / right
      icon: 'warning sign', // icon in semantic-UI
      time: 3, // time
      })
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

  $("#run_test").on('click', async function(){
    if(!await serial.get_status()){
      show_worning(
        'No device connected',
        'Plees connect a device to run test'
      );
      return;
    }
    var device_type = $("[name='device_select']").val();

    if(device_type!=0){
      $("#run_test").attr("disabled", "disabled");
      const test_config = await get_config(device_type);
      tester = new TestRunner(test_config, device_type, serial);
      await tester.run_tests();
      $("#run_test").attr("disabled", null);
    }else{
      show_worning(
        'No test config selected', 
        'Select a device to test before pressing run test'
      );
    }
  });

  $("#cancel_test").on('click', async function(){
    try{
      await tester.stop_test_run();
      show_notification(
        "Test run Canceled",
        ""
      );
    }catch(error){
      show_worning(
        "No test running",
        ""
        );
    }

  });

  $('.ui.dropdown').dropdown();

});