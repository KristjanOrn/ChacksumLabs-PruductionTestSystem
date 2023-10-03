import Serial from './test_serial.js';
import TestRunner from './test_runner/test_runner.js';
import config_manager from './config_manager/config_manager.js';
import config_editor from './config_manager/config_editor.js'
import equipment_handler from './test_runner/equipment_handler.js';
import connection_handler from './test_runner/connection_handler.js';


$(document).ready(function () {

    let connections = [];
    let equipment;
    let tester;
    let test_config_text = document.getElementById('yaml-editor');
    let json_command_text = document.getElementById('json-editor');
    let conf_editor = new config_editor(test_config_text, 'yaml');
    let json_editor = new config_editor(json_command_text,'json');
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

    $('#device_type_table').on('click','tr', async function() {
        let selected_row = this;
        if(await cm.is_config_edited()){
            $("#unsaved_changes_modal").modal({
                closable: false,
                onApprove: async function() {
                  // Handle "Continue" button click
                  await select_device_type(selected_row);
                },
                onDeny: async function() {
                  // Handle "Cancel" button click
                  return;
                }
            }).modal('show');
        }else{
            await select_device_type(selected_row);
        }
    });

    async function select_device_type(selected){
        var device_type_id = $(selected).attr('data'); // get data from second cell of clicked row;
        selected_device = device_type_id;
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
            $("#unsaved_changes_modal").modal({
                closable: false,
                onApprove: async function() {
                  // Handle "Continue" button click
                    await cm.unlock_editor(conf_editor);
                    await select_config(selected_row);
                },
                onDeny: async function() {
                  // Handle "Cancel" button click
                    return;
                }
            }).modal('show');
        }else{
            await cm.unlock_editor(conf_editor);
            await select_config(selected_row);    
        }
    }); 
    
    // Handle click on config history table rows
    $('#history_table').on('click', 'tr', async function () {
        var selected_row = $(this).attr('data');
        if(await cm.is_config_edited()){
            $("#unsaved_changes_modal").modal({
                closable: false,
                onApprove: async function() {
                  // Handle "Continue" button click
                    console.log("Continuing without saving...");
                    await cm.lock_editor(conf_editor);
                    await select_config(selected_row);
                },
                onDeny: async function() {
                  // Handle "Cancel" button click
                    console.log("Canceled");
                    return;
                }
            }).modal('show');
        }else{
            await cm.lock_editor(conf_editor);
            await select_config(selected_row);    
        }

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
        selected_config = conf_id;
        await cm.load_config(conf_id);
        var selected = "[data='" + conf_id + "']";
         // Select elements in multiple contexts and combine them into a single jQuery object
        var selectedElements = $()
            .add(selected, "#draft_table")
            .add(selected, "#history_table");
        $("[name='name']", "#save_draft_modal").val(selectedElements.text());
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
                show_notification("","Config succsesfully saved");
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
            show_notification("","Config succsesfully saved");
            $("[name='name']", "#new_config_modal").val("");
            $("[name='changelog']", "#new_config_modal").val("");
            await select_config(selected_config);
            await cm.clear_editors();
            await cm.unlock_editor(conf_editor);
        }else{
            $("[name='name_warning']", "#new_config_modal").css("display", "inline");
        }
    });

    $("#cancel_run_test_btn").on('click', ()=>{
        tester.stop_test_run();
    });

    $("#run_test_btn").on('click', async function(){
        if(connections.length === 0){
            show_warning(
              'No device connected',
              'Plees connect a device to run test'
            );
            return;
        }
        if(selected_device===0){
            show_warning(
                'No devce selected', 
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
        $("#run_test_btn").hide();
        $("#cancel_run_test_btn").show();
        test_table_html = "";
        $("#test_result_table").html(test_table_html);
        const test_config = await conf_editor.get_yaml_from_editor();
        equipment = new equipment_handler();
        let equipment_status = await equipment.identify_equipment(connections, test_config.equipment);
        if(equipment_status.status==='ok'){
            tester = new TestRunner(test_config, {}, selected_device, null, equipment, update_result_table);
            await tester.run_tests();
        }else{
            show_warning("Unable to identify equipment", equipment_status.error);
        }
        $("#run_test_btn").show();
        $("#cancel_run_test_btn").hide();
      });
    
    $("#json_editor_tab").on('click', async function(){
        if(selected_config!=0){
            if(await cm.is_json_command_enabled()){
                await cm.unlock_editor(json_editor);
            }else{
                await cm.lock_editor(json_editor);
                show_warning("JSON commands not enabled","Set the dut format to 'json' to use json comands")
            }
        }
    });

    if('serial' in navigator){
        console.log("Serial supported");
        $("#connect_button").on('click', async function(){

            let device = new connection_handler();
            let ret = await device.connect_serial_device();
            if(ret.status ==="error"){
                show_warning("Warning", ret.error);
                return;
            }
            connections.push(device);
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
    }else{
        console.log("Serial NOT supported");
        show_warning("Serail not Supported", "It apears that your browser does not support serial connection that is requiered to run tests");
    }

    async function update_config_manager_tables(result){
        await $("#history_table").html("");
        $("#draft_table").html("");

        var row ;
        var name;
        var actionsCell;
        var changelog_btn;

        result.forEach(conf => {
                row = $('<tr>').attr('data', conf['id']);
                name = $('<td>').text(conf['name']);
                actionsCell = $('<td>').css({'text-align': 'right'});
                changelog_btn = $('<button>').addClass('ui icon blue button').append($('<i>').addClass('ui clipboard outline icon')).attr('data', conf['id']);
                actionsCell.append(changelog_btn);
                row.append(name, actionsCell);
            if(conf['revision']!=0){
                $('#history_table').append(row);
            }else{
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