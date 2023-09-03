import Serial from './test_serial.js';
import TestRunner from './test_runner.js'

$(document).ready(function(){
  
  
  const serial = {};
  let tester;
  let test_table_html = "";

  if('serial' in navigator){
    console.log("Serial supported");
  }else{
    console.log("Serial NOT supported");
  }

  $("#connect_button").on('click', async function(){
    let equipment = new Serial();

    if(await equipment.connect()){
      let vendorId;
      try{
        const portInfo = await equipment.port.getInfo()
        vendorId = portInfo.usbVendorId;
        serial[vendorId] = equipment;
        show_notification("Connected","");
      }catch(error){
        show_worning(
          'Problem opening serial port',
          'Make sure a serial device is connected and you are connecting to the corect device', 
        );
      }
      var row = $('<tr>');
      var infoCell = $('<td>').text("Connected to: ");
      var idCell = $('<td>').text(vendorId);
      var actionsCell = $('<td>');
      var disconnectButton = $('<button>').addClass('ui negative button mini').text('Disconnect');
    
      disconnectButton.click(async function() {
        if(await serial[vendorId].disconnect()){
          show_notification("Disconnected")
          row.remove();
          delete serial[vendorId];
        }else{
          show_worning(
            'Problem closing serial port',
            '', 
          );
        }
      });
    
      actionsCell.append(disconnectButton);
      row.append(infoCell, idCell, actionsCell);
      $('#device_table tbody').append(row);
    }else{
      show_worning(
        'Problem opening serial port',
        'Make sure a serial device is connected and you are connecting to the corect device', 
      );
    }    
  });

  async function get_config(device_type){
    return new Promise((resolve, reject)=>{
      $.ajax({
          dataType: "json",
          url: "api/get_latest_config/" + device_type,
          success: function(data) {
            resolve(data);
          }
      });
    });  
  }

  async function update_result_table(stage_name, report){
    if(report['result']==="Passed"){
        test_table_html = test_table_html + 
        "<tr class='positive'><td>";
    }else{
        test_table_html = test_table_html + 
        "<tr class='negative'><td>"
    }
    test_table_html = 
        test_table_html + stage_name+
        "</td><td>"+report['description']+
        "</td><td>"+report['error']+
        "</td><td class='right aligned'>";
    
    if(report['result']==="Passed"){
        test_table_html = test_table_html +
            "Passed</td></tr>";
    }else{
        test_table_html = test_table_html +
            "Failed</td></tr>";
    }
    $("#test_table").html(test_table_html);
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
    if(Object.keys(serial).length === 0){
      show_worning(
        'No device connected',
        'Plees connect a device to run test'
      );
      return;
    }
    var device_type = $("[name='device_select']").val();

    if(device_type!=0){
      $("#run_test").attr("disabled", "disabled");
      test_table_html = "";
      $("#test_table").html(test_table_html);
      const test_config = await get_config(device_type);
      tester = new TestRunner(test_config['config'], device_type, test_config['id'], serial, update_result_table);
      await tester.run_tests();
      if(await tester.save_results()){
        show_notification("Test run succsesfully saved", "");
      }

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