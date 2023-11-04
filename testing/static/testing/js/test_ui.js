import equipment_handler from './test_runner/equipment_handler.js';
import TestRunner from './test_runner/test_runner.js'

$(document).ready(function(){
  
  //forgetAllPorts();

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

  $("#manage_connection_button").on('click', async function(){
    $('#connection_table').html("");  
    var device_type = $("[name='device_select']").val();
    let row = $('<tr>');
    if(device_type != ""){
      let config = await get_config(device_type);
      console.log(config);
      if(config.config.hasOwnProperty("equipment")){
        let equipment_conf = config.config.equipment
        for(let equip in equipment_conf){
          row = $('<tr>');
          let name = $('<td>').text(equip)
          let com_type = $('<td>').text(equipment_conf[equip].com_type);
          let action_cell = $('<td>').attr('id', equip);
          // Check if equipment is connected
          let equipment_status = await equipment.identify_equipment({[equip]:equipment_conf[equip]});
          
          if(equipment_status.status === "redundant" || equipment_status.status==="ok"){
            // equipment is connected
            action_cell.append('<div class="ui green horizontal label">Connected</div>')
          }else{
            // Not connected, show add button that connects a device
            var add_button = $('<button>').addClass('ui button mini').text('Add');
            add_button.click(async function(){
              let ret = await equipment.add_equipment(equipment_conf[equip], equip);
              console.log("#"+equip);
              console.log(ret);
              if(ret.status==="ok"){
                // TODO update row with connected label
                console.log("#"+equip);
                $("#"+equip).html('<div class="ui green horizontal label">Connected</div>')
              }else{
                show_warning("Warning", ret.msg);
              }
            });
            action_cell.append(add_button);
          }
          row.append(name, com_type,action_cell);
          $('#connection_table').append(row);  
        }
      }else{
        show_warning("Warning", "Test config has not equipment entry");
      }
      $("#connection_modal").modal("show");
    }else{
      show_warning("Select a device to test","");
    }
  });

  async function get_config(device_type){
    return new Promise((resolve, reject)=>{
      $.ajax({
          dataType: "json",
          url: "api/get_latest_config/" + device_type,
          success: function(data) {
            if(data.status == 'ok'){
              resolve(data);
            }else{
              show_warning("Warning", data.msg);
            }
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
      let equipment_status = await equipment.check_connections(test_config.config.equipment);
      if(equipment_status.status === 'ok'){
        tester = new TestRunner(test_config['config'], test_config['json_commands'], device_type, test_config['id'], equipment, update_result_table);
        await tester.run_tests();
        if(await tester.save_results()){
          show_notification("Test run succsesfully saved", "");
        }else{
          show_warning("Test run NOT saved","");
        }
      }else{
        show_warning("Warning",equipment_status.msg);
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
      const test_config = await get_config(device_type);
      await connect_equipment(test_config);
    }
  });

  async function connect_equipment(equipment_conf){
    $("#run_test").attr("disabled", "disabled");
    await equipment.disconnect_all();
    let equipment_status = await equipment.identify_equipment(equipment_conf);
    if(equipment_status.status === "ok"){
      await show_notification("Connected", " Successfully connected to equipment");
      // TODO: Update UI to indicate that equipment is connected and ready to test
      $("#connection_indicator").text("Connected");
      $("#connection_indicator").removeClass("red").addClass("green");
    }else if(equipment_status.status === "failed"){
      // cound not finde all the equipment, open connection setup modal
      $("#connection_indicator").text("Disonnected");
      $("#connection_indicator").removeClass("green").addClass("red");
      show_warning("Warning", equipment_status.msg);
    }else{
      $("#connection_indicator").text("Disonnected");
      $("#connection_indicator").removeClass("green").addClass("red");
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
      const test_config = await get_config(value);
      await connect_equipment(test_config);
    },
  });

  async function forgetAllPorts() {
    try {
      // Get a list of all connected ports
      const ports = await navigator.serial.getPorts();
  
      // Close each port in the list
      for (const port of ports) {
        await port.forget();
      }
  
      console.log('All ports have been closed and forgotten.');
    } catch (error) {
      console.error('Error while forgetting ports:', error);
    }
  }

});