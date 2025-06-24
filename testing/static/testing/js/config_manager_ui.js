import Serial from './test_serial.js';
import TestRunner from './test_runner/test_runner.js';
import config_manager from './config_manager/config_manager.js';
import config_editor from './config_manager/config_editor.js'
import equipment_handler from './test_runner/equipment_handler.js';


$(document).ready(function () {

    let equipment = new equipment_handler();
    let tester;
    let test_config_text = document.getElementById('yaml-editor');
    let json_command_text = document.getElementById('json-editor');
    let conf_editor = new config_editor(test_config_text, 'yaml');
    let json_editor = new config_editor(json_command_text,'application/json');
    let cm = new config_manager(conf_editor, json_editor);
    let selected_config = 0;
    let selected_device = 0;
    let test_table_html = "";
    $('.tabular.menu .item').tab();

    // Reload editors when a tab is selected
    $('.menu .item').on('click', function() {
        const activeTab = $(this).attr('data-tab');
        if (activeTab === 'tab1') {
            conf_editor.refresh();
        } else if (activeTab === 'tab2') {
            json_editor.refresh();
        }
    });

    // Reload editors when a tab is selected
    $('.menu .item').on('click', function() {
        const activeTab = $(this).attr('data-tab');
        if (activeTab === 'tab1') {
            conf_editor.refresh();
        } else if (activeTab === 'tab2') {
            json_editor.refresh();
        }
    });

    /**
     *  Display the unsaved changes modal, returns true if user confirms to continue
     *  and false if user cancels.
     */
    function show_unsave_changes_modal() {
        return new Promise((resolve) => {
            $("#unsaved_changes_modal").modal({
                closable: false,
                onApprove: function() {
                    console.log("Continuing without saving...");
                    resolve(true); // Resolve with true when user approves
                },
                onDeny: function() {
                    resolve(false); // Resolve with false when user cancels
                }
            }).modal('show');
        });
    }

    $('#device_type_table').on('click','tr', async function() {
        let selected_row = this;
        if(await cm.is_config_edited()){
            if( await show_unsave_changes_modal()){
                // User confirmed to continue
                await select_device_type(selected_row);
            }
        }else{
            await select_device_type(selected_row);
        }
    });

    async function select_device_type(selected){
        equipment.disconnect_all();
        $("#connection_indicator").text("Disconnected");
        $("#connection_indicator").removeClass("green").addClass("red");
        var device_type_id = $(selected).attr('data'); // get data from second cell of clicked row;
        device_type_id = Number(device_type_id.substring(device_type_id.indexOf('-') + 1));
        selected_device = device_type_id;
        selected_config = 0;
        let result = await cm.get_config_history(device_type_id);
        await update_config_manager_tables(result);
        $("#test_result_table").html("");
        $(selected).addClass('active').siblings().removeClass('active');
        await cm.clear_editors();
    }

    // Handle click on drafts table
    $('#draft_table').on('click', 'tr', async function () {
        // Get the selected row's content and update the main text area
        var selected_row = $(this).attr('data');
        if(await cm.is_config_edited()){
            if(await show_unsave_changes_modal()){
                // User confirmed to continue
                await cm.unlock_editor(conf_editor);
                await select_config(selected_row);    
            }
        }else{
            await cm.unlock_editor(conf_editor);
            await select_config(selected_row);    
        }
    }); 
    
    // Handle click on config history table rows
    $('#history_table').on('click', 'tr', async function () {
        var selected_row = $(this).attr('data');
        if(await cm.is_config_edited()){
            if(await show_unsave_changes_modal()){
                // User confirmed to continue
                await cm.lock_editor(conf_editor);
                await cm.lock_editor(json_editor);
                await select_config(selected_row);
            }
        }else{
            await cm.lock_editor(conf_editor);
            await cm.lock_editor(json_editor);
            await select_config(selected_row);
        }
        show_message("Note", "Released config is read only, create a draft to edit this config");
    });

    $('#test_result_table').on('click', 'tr', async function() {
        var data = $(this).find('td:eq(0)').text(); // get data from second cell of clicked row;  
        try{
            let entry = document.getElementById(data+'r').style.display;
            if(entry === 'none'){
                document.getElementById(data+'d').style.display = "table-row";
                document.getElementById(data+'r').style.display = "table-row";
                document.getElementById(data+'e').style.display = "table-row";
            }else{
                document.getElementById(data+'d').style.display = "none";
                document.getElementById(data+'r').style.display = "none";
                document.getElementById(data+'e').style.display = "none";
            }
        }catch(error){
        }
    });

    async function select_config(conf_id){
        equipment.disconnect_all();
        $("#connection_indicator").text("Disconnected");
        $("#connection_indicator").removeClass("green").addClass("red");
        selected_config = conf_id;
        await cm.load_config(conf_id);
        var selected = "[data='" + conf_id + "']";
         // Select elements in multiple contexts and combine them into a single jQuery object
        var selectedElements = $()
            .add(selected, "#draft_table")
            .add(selected, "#history_table");
        $("[name='name']", "#save_draft_modal").val(selectedElements.find("td[name='name']").text().trim());
        $("[name='name']", "#release_modal").val(selectedElements.text());
        $(selected).addClass('active').siblings().removeClass('active');
        $('#draft_table tr').not(selected).removeClass('active');
        $('#history_table tr').not(selected).removeClass('active');
        if(await cm.is_json_command_enabled()){
            await cm.unlock_editor(json_editor);
        }else{
            await cm.lock_editor(json_editor);
        }
    }
    
    function update_result_table(stage_name, report){

        if(report['result']==="Passed"){
            test_table_html += 
            "<tr class='positive'>";
        }else{
            test_table_html += 
            "<tr class='negative'>"
        }
        test_table_html += "<td>"+stage_name+"</td>";
            
        if(report['result']==="Passed"){
            test_table_html +=
                "<td>Passed</td></tr>";
        }else{
            test_table_html +=
                "<td>Failed</td></tr>";
        }
        if(report['description']!==''){
            test_table_html += 
                "<tr style='display:none;' id='"+stage_name+"d'>"+
                    "<td colspan='2'><b>Description: </b>"+report['description']+"</td>"+
                "</tr>";
        }
        if(stage_name==="identify"){
            test_table_html += 
                "<tr style='display:none;' id='"+stage_name+"r'>"+
                    "<td colspan='2'>"+
                        "<div class='ui bulleted list'>"+
                            "<div class='item'>First test: "+report['first_test']+"</div>"+
                            "<div class='item'>Device ID: "+report['id']+"</div>"+
                            "<div class='item'>Runtime: "+report['runtime']+" ms</div>"+
                        "</div>"+
                    "</td>"+
                "</tr>";
        }else{
            test_table_html +=
                "<tr style='display:none;' id='"+stage_name+"r'>"+
                    "<td>"+
                        "<b>Criteria</b>"+
                        "<div class='ui bulleted list'>";
            for(let criteria in report['criteria']){
                test_table_html+="<div class='item'>"+criteria+": "+report['criteria'][criteria]+"</div>";
            }
            test_table_html +=
                        "</div>"+
                    "</td>"+
                    "<td>"+ 
                        "<div class='ui bulleted list'>"+
                            "<div class='item'>Value: "+report['val']+"</div>"+
                            "<div class='item'>Run time: "+report['runtime']+"ms</div>"+
                        "</div>"+
                    "</td>"+
                "</tr>";
        }
        if(report['error']){
            test_table_html +=
                "<tr style='display:none;' id='"+stage_name+"e'>"+
                    "<td colspan='2'><b>Error: </b>"+
                        report['error']+
                    "</td>"+
                "</tr>";
        }
        $("#test_result_table").html(test_table_html);
    }

    $('#save_draft_btn').on('click', async function () {
        if(selected_config!=0){
            $("#save_draft_modal").modal("show");        
            if(await cm.is_conf_released(selected_config)){
                $("[name='name']", "#save_draft_modal").prop("readOnly", false);
            }else{
                $("[name='name']", "#save_draft_modal").attr("readOnly", true);
            }
        }else{
            show_warning("", "No config selected");
        }
    });

    $('#save_draft_conf_btn').on('click', async function(){
        let name = $("[name='name']", "#save_draft_modal").val().trim();
        let changelog = $("[name='changelog']", "#save_draft_modal").val();
        if(name!=""){
            if(selected_config !== 0){
                let conf_id = await cm.save_config(selected_config, name, changelog);
                let result = await cm.get_config_history(selected_device);
                await update_config_manager_tables(result);
                await select_config(conf_id);
                await cm.unlock_editor(conf_editor);
                show_notification("","Config successfully saved");
            }else{
                show_warning("", "No config selected");
            }
            $("#save_draft_modal").modal("hide");
            $("[name='changelog']", "#save_draft_modal").val("");
        }else{
            $("[name='name_warning']", "#save_draft_modal").css("display", "inline");

        }
    });

    $("#release_btn").on('click', async function(){
        if(selected_config === 0){
            show_warning("", "No config selected");
        }else if(selected_device === 0){
            show_warning("", "No device type selected");
        }else if(await cm.is_conf_released(selected_config)){
            $("#already_released_modal").modal("show");
        }else{
            let conf = await conf_editor.get_yaml_from_editor();
            if(conf.status !="ok"){
                show_warning("Error in config", conf.msg);
                return;
            }
            let json = await json_editor.get_json_from_editor();
            if(json.status !="ok"){
                show_warning("Error in config", json.msg);
                return;
            }
            if(!await cm.is_config_edited()){
                $("[name='changelog']", "#release_modal").val(await cm.get_selected_changelog());
                $("#release_modal").modal("show");
            }else{
                show_warning("Unsaved changes in editor", "You have unsaved changes in your editor, config must be saved before releasing")
            }
        }
    });

    $('#release_new_conf_btn').on('click', async function(){
        await cm.release_config(selected_config, await cm.get_selected_changelog());
        let result = await cm.get_config_history(selected_device);
        await update_config_manager_tables(result);
        $("#release_modal").modal("hide");
    });

    $("#new_config_btn").on('click', function(){
        if(selected_device!=0){
            $("#new_config_modal").modal("show");
        }else{
            show_warning("", "No device type selected");
        }
    });

    $("#save_new_conf_btn").on('click', async function(){
        let name = $("[name='name']", "#new_config_modal").val().trim();
        console.log("save new config button pressed");
        if(name != ""){
            let changelog = $("[name='changelog']", "#new_config_modal").val();
            selected_config = await cm.save_new_config(name, changelog, selected_device);
            $("#new_config_modal").modal("hide");
            let result = await cm.get_config_history(selected_device);
            await update_config_manager_tables(result);
            show_notification("","Config successfully saved");
            $("[name='name']", "#new_config_modal").val("");
            $("[name='changelog']", "#new_config_modal").val("");
            await select_config(selected_config);
            await cm.load_config(selected_config);
            await cm.unlock_editor(conf_editor);
        }else{
            $("[name='name_warning']", "#new_config_modal").css("display", "inline");
        }
    });

    $("#cancel_run_test_btn").on('click', ()=>{
        tester.stop_test_run();
    });

    $("#run_test_btn").on('click', async function(){
        if(selected_device===0){
            show_warning(
                'No device selected', 
                'Select a device to test before pressing run test'
            );
            return;
        }
        if(selected_config===0){
            show_warning(
                'No config selected', 
                'Select a config to test before pressing run test'
            );
            return;
        }
        const test_config = await conf_editor.get_yaml_from_editor();
        if(test_config.status !="ok"){
            show_warning("Error in config", test_config.msg);
            return;
        }
        const json_commands = await json_editor.get_json_from_editor();
        if(json_commands.status !="ok"){
            show_warning("Error in config", json_commands.msg);
            return;
        }
        test_table_html = "";
        $("#test_result_table").html(test_table_html);
        let connection_status = await equipment.check_connections(test_config.config.equipment);
        if(await cm.is_config_edited()||connection_status.status ==="failed"){
            await connect_equipment({equipment:test_config.config.equipment, json_commands:json_commands.config});
            await new Promise((resolve) => setTimeout(resolve, 2000));
        }
        connection_status = await equipment.check_connections(test_config.config.equipment);
        $("#run_test_btn").hide();
        $("#cancel_run_test_btn").show();
        
        if(connection_status.status === 'ok'){
            tester = new TestRunner(test_config.config, selected_device,0, null, equipment, update_result_table);
            await tester.run_tests();
        }else{
            show_warning("Warning",connection_status.msg);
        }
        $("#run_test_btn").show();
        $("#cancel_run_test_btn").hide();
      });
    
    $("#json_editor_tab").on('click', async function(){
        if(selected_config!=0){
            if(await cm.is_conf_released(selected_config)){
                await cm.lock_editor(json_editor);
            }else{
               if(await cm.is_json_command_enabled()){
                    await cm.unlock_editor(json_editor);
                }else{
                    await cm.lock_editor(json_editor);
                    show_warning("JSON commands not enabled","Set the dut format to 'json' to use json commands")
                }
            }
        }
    });

    $("#refresh_connection_button").on('click', async function(){
        if(selected_config!=0 && selected_device!=0){
            let conf = await conf_editor.get_yaml_from_editor();
            if(conf.status !="ok"){
                show_warning("Error in config", conf.msg);
                return;
            }
            let json = await json_editor.get_json_from_editor();
            if(json.status !="ok"){
                show_warning("Error in config", json.msg);
                return;
            }
            await connect_equipment({equipment:conf.config.equipment, json_commands:json.config});
        }else{
            show_warning("Warning", "please select a config so equipment can be connected and setup")
        }
    });

    $("#manage_connection_button").on('click', async function(){
        $('#connection_table').html("");  
        let row = $('<tr>');
        if(selected_device != 0){
          let conf = await conf_editor.get_yaml_from_editor();
          let json = await json_editor.get_json_from_editor();
          if(conf.status !="ok"){
            show_warning("Error in config", conf.msg);
            return;
          }
          if(conf.config.hasOwnProperty("equipment")){
            let equipment_conf = conf.config.equipment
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
                  let ret = await equipment.add_equipment({equipment:equipment_conf[equip], json_commands: json.config}, equip);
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

    async function connect_equipment(equipment_conf){
        $("#run_test_btn").attr("disabled", "disabled");
        var ret = await equipment.disconnect_all();
        if(ret.status === "error"){
          show_warning("Error", ret.msg);
        }
        let equipment_status = await equipment.identify_equipment(equipment_conf);
        if(equipment_status.status === "ok"){
          await show_notification("Connected", " Successfully connected to equipment");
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
          $("#run_test_btn").attr("disabled", null);
        }, 2000); // This will execute the code after a 2-second delay
      }

    async function update_config_manager_tables(result){
        await $("#history_table").html("");
        $("#draft_table").html("");
        // Return if result variable is empty
        if(Object.keys(result).length===0){
            return;
        }
        var row ;
        var revision;
        var name;
        var actionsCell;
        var changelog_btn;

        result.forEach(conf => {
                row = $('<tr>').attr('data', conf['id']);
                revision = $('<td>').text("Rev: "+conf['revision']);
                name = $('<td>').text(conf['name']);
                name.attr('name', 'name')
                actionsCell = $('<td>').css({'text-align': 'right'});
                changelog_btn = $('<button>').addClass('ui icon blue button').append($('<i>').addClass('ui clipboard outline icon')).attr('data', conf['id']);
                actionsCell.append(changelog_btn);
            if(conf['revision']!=0){
                row.append(revision, name, actionsCell);
                $('#history_table').append(row);
            }else{
                row.append(name, actionsCell);
                $("#draft_table").append(row);
            }
            changelog_btn.on('click', async function(){
                let selected_id = $(this).attr('data');
                $("#changelog_model_header").text(conf['name']+' - Changelog');
                $("#changelog_text_id").text(await cm.get_changelog_from_id(selected_id))
                $("#changelog_modal").modal("show");        
            });
        });
    }


    function show_warning(label, msg){
        $.uiAlert({
          textHead: label, // header
          text: msg, // Text
          bgcolor: '#F2711C', // background-color
          textcolor: '#fff', // color
          position: 'bottom-right',// position . top And bottom ||  left / center / right
          icon: 'warning sign', // icon in semantic-UI
          time: 10, // time
          })
    }

    function show_message(label, msg){
         $.uiAlert({
          textHead: label, // header
          text: msg, // Text
          bgcolor: '#808080', // background-color
          textcolor: '#fff', // color
          position: 'bottom-right',// position . top And bottom ||  left / center / right
          time: 3, // time
        });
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

});