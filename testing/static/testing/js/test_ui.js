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
          let com_type = $('<td>').text(equipment_conf[equip]["com-type"]);
          let action_cell = $('<td>').attr('id', equip);
          // Check if equipment is connected
          let equipment_status = await equipment.check_connections({[equip]:equipment_conf[equip]});
          if(equipment_status.status === "redundant" || equipment_status.status==="ok"){
            // equipment is connected
            action_cell.append('<div class="ui green horizontal label">Connected</div>')
          }else{
            // Not connected, show add button that connects a device
            var add_button = $('<button>').addClass('ui button mini').text('Add');
            add_button.click(async function(){
              let ret = await equipment.add_equipment({equipment:equipment_conf[equip], json_commands: config.json_commands}, equip);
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

  async function handle_manual_id(){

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
  
  async function run_test(device_id){
    var device_type = $("[name='device_select']").val();

    if(device_type!=0){
      $("#run_test_btn").attr("disabled", "disabled");
      test_table_html = "";
      $("#test_table").html(test_table_html);
      const test_config = await get_config(device_type);
      let equipment_status = await equipment.check_connections(test_config.config.equipment);
      if(equipment_status.status === 'ok'){
        tester = new TestRunner(test_config['config'], device_type, device_id, test_config['id'], equipment, update_result_table);
        await tester.run_tests();
        let ret = await tester.save_results();
        if(ret.status==="ok"){
          show_notification("Test run successfully saved", "");
        }else if(ret.status==="error"){
          show_warning("Test run NOT saved",ret.msg);
        }else{
          show_warning("Problem saving test report");
        }
      }else{
        show_warning("Warning",equipment_status.msg);
      }     
      $("#run_test_btn").attr("disabled", null);
    }else{
      show_warning(
        'No test config selected', 
        'Select a device to test before pressing run test'
      );
    }
  }

  $("#run_test_btn").on('click', async function(){
    var device_type = $("[name='device_select']").val();
    const test_config = await get_config(device_type);
    if(test_config.config.identify.dut.manual_id){
      if(await validate_id($("#device_id_text_box").val())){
        run_test(Number($("#device_id_text_box").val()));
      }
    }else{
      await run_test(0);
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
    $("#test_table").html("")
    var device_type = $("[name='device_select']").val();
    if(device_type !=""){
      const test_config = await get_config(device_type);
      await connect_equipment({equipment:test_config.config.equipment, json_commands:test_config.json_commands});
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
      // could not find all the equipment, open connection setup modal
      $("#connection_indicator").text("Disconnected");
      $("#connection_indicator").removeClass("green").addClass("red");
      show_warning("Warning", equipment_status.msg);
    }else{
      $("#connection_indicator").text("Disconnected");
      $("#connection_indicator").removeClass("green").addClass("red");
      show_warning("Warning", equipment_status.msg);
    }
    setTimeout(function() {
      // Code to execute after the specified delay
      $("#run_test").attr("disabled", null);
    }, 2000); // This will execute the code after a 2-second delay
  }

  $('#device_selection').dropdown({
    onChange: async function (value, text, $selectedItem) {
      // Handle the selection change here
      const test_config = await get_config(value);
      if(test_config.config.identify.dut.manual_id){
        $("#device_id_input").show();
      }else{
        $("#device_id_input").hide();
      }
      test_table_html = "";
      $("#test_table").html(test_table_html);
      await connect_equipment({equipment:test_config.config.equipment, json_commands:test_config.json_commands});
    },
  });

  $('#device_id_text_box').keypress(async function(event) {
    // Check if the Enter key is pressed (key code 13)
    if (event.which === 13) {
      if(await validate_id($("#device_id_text_box").val())){
        run_test(Number($("#device_id_text_box").val()));
      }
    }
  });

  async function get_device_type_info(device_type){
    return new Promise((resolve)=>{
        $.ajax({
            dataType: "json",
            url: "/scanning/api/get_device_type_info/"+device_type,
            success: function(data) {   
                resolve(data);
            }
        });
    });
  }

  async function validate_id(device_id){
    let device_type = $("[name='device_select']").val();
    let type_info = await get_device_type_info(device_type);
    if(device_id===""){
      show_warning("Missing ID", "Please provide an ID for the device you are testing");
      return false;
    }else if(!Number.isInteger(Number(device_id))){
      show_warning("Invalid device ID", "The ID entered should be an integer");
      return false;
    }else if(device_id > type_info.highest_id || device_id < type_info.lowest_id){
      show_warning("Invalid ID", " The ID entered is out of the configured ID range for this device");
      return false;
    }
    return true;
  }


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