import equipment_handler from './test_runner/equipment_handler.js';
import TestRunner from './test_runner/test_runner.js'
import connection_handler from './test_runner/connection_handler.js'

$(document).ready(function(){
  
  
  let connections = [];
  let equipment = new equipment_handler();
  let tester;
  let test_table_html = "";

  if('serial' in navigator){
    console.log("Serial supported");
  }else{
    console.log("Serial NOT supported");
  }

  $("#connect_button").on('click', async function(){
    const ports = await navigator.serial.getPorts();
    console.log(ports)
    let device = new connection_handler();
    let ret = await device.connect_serial_device();
    if(ret.status === 'error'){
      show_warning('Warning', ret.error);
      return;
    }
    connections.push(device);
    let device_data = await device.get_equipment_info();
    var row = $('<tr>');
    var infoCell = $('<td>').text("Connected to: ");
    var idCell = $('<td>').text(device_data.ids.vendor_id);
    var actionsCell = $('<td>');
    var disconnectButton = $('<button>').addClass('ui negative button mini').text('Disconnect');
  
    disconnectButton.click(async function() {
      let ret = await device.disconnect();
      if(ret.status==='ok'){
        show_notification("Disconnected")
        row.remove();
        // Remove the device from the connections array
        const index = connections.indexOf(device);
        if (index !== -1) {
          connections.splice(index, 1);
        }
      }else{
        show_warning(
          'Problem closing serial port',
          ret.error, 
        );
      }
    });
  
    actionsCell.append(disconnectButton);
    row.append(infoCell, idCell, actionsCell);
    $('#device_table tbody').append(row);  
  });

  $("#connection_button").on('click', async function(){
    console.log("manage connections button pressed");
    $("#connection_modal").modal("show");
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

  function show_warning(label, msg){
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
    var device_type = $("[name='device_select']").val();

    if(device_type!=0){
      $("#run_test").attr("disabled", "disabled");
      test_table_html = "";
      $("#test_table").html(test_table_html);
      const test_config = await get_config(device_type);
      if(equipment.is_connected){
        tester = new TestRunner(test_config['config'], test_config['json_commands'], device_type, test_config['id'], equipment, update_result_table);
        await tester.run_tests();
        if(await tester.save_results()){
          show_notification("Test run succsesfully saved", "");
        }else{
          show_warning("Test run not saved","");
        }
      }else{
        show_warning("Warning","Unable to identify equipment");
      }     
      $("#run_test").attr("disabled", null);
    }else{
      show_warning(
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
      show_warning(
        "No test running",
        ""
        );
    }

  });

  $("#refresh_connection_button").on('click', async function(){
    var device_type = $("[name='device_select']").val();
    if(device_type !=""){
      await connect_equipment(device_type);
    }
  });

  async function connect_equipment(device_type){
    $("#run_test").attr("disabled", "disabled");
    const test_config = await get_config(device_type);
    await equipment.disconnect_all();
    let equipment_status = await equipment.identify_equipment(test_config.config.equipment);
    if(equipment_status.status === "ok"){
      await show_notification("Connected", " Successfully connected to equipment");
      // TODO: Update UI to indicate that equipment is connected and ready to test
    }else if(equipment_status.status === "failed"){
      // cound not finde all the equipment, open connection setup modal
      show_warning("Warning", equipment_status.msg);
    } else if(equipment_status.status === "error"){
      show_warning("Warning", equipment_status.msg);
    }else if (equipment_status.status ==="unauthorised"){
      show_warning("Warning", equipment_status.msg);
    }
    setTimeout(function() {
      // Code to execute after the specified delay
      $("#run_test").attr("disabled", null);
    }, 2000); // This will execute the code after a 2-second delay
  }

  $('.ui.dropdown').dropdown({
    onChange: async function (value, text, $selectedItem) {
      // Handle the selection change here
      await connect_equipment(value);
    },
  });

});