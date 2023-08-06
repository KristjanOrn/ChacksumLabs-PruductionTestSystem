import Serial from './test_serial.js';
import TestRunner from './test_runner.js';
import config_editor from './config_manage/config_editor.js';

$(document).ready(function () {

    const serial = {};
    let tester;

    var text_area = document.getElementById('yaml-editor');
    let editor = new config_editor(text_area);
    let selected_config = 0;
    let selected_device = 0;

    $('#device_type_table').on('click','tr', async function() {
        let selected_row = this;
        if(await editor.is_config_edited()){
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
        let result = await editor.get_config_history(device_type_id);
        await update_config_manager_tables(result);
        $("#test_result_table").html("");
        $("#editor_tab").text($(selected).find('td:eq(0)').text());
        $(selected).addClass('active').siblings().removeClass('active');
        await editor.clear_editor();
    }

    // Handle click on drafts table
    $('#draft_table').on('click', 'tr', async function () {
        // Get the selected row's content and update the main text area
        let selected_row = this;
        if(await editor.is_config_edited()){
            $("#unsaved_changes_modal").modal({
                closable: false,
                onApprove: async function() {
                  // Handle "Continue" button click
                    await editor.unlock_editor();
                    await select_config(selected_row);
                },
                onDeny: async function() {
                  // Handle "Cancel" button click
                    return;
                }
            }).modal('show');
        }else{
            await editor.unlock_editor();
            await select_config(selected_row);    
        }
    }); 
    
    // Handle click on config history table rows
    $('#history_table').on('click', 'tr', async function () {
        let selected_row = this;
        if(await editor.is_config_edited()){
            $("#unsaved_changes_modal").modal({
                closable: false,
                onApprove: async function() {
                  // Handle "Continue" button click
                    console.log("Continuing without saving...");
                    await editor.lock_editor();
                    await select_config(selected_row);
                },
                onDeny: async function() {
                  // Handle "Cancel" button click
                    console.log("Canceled");
                    return;
                }
            }).modal('show');
        }else{
            await editor.lock_editor();
            await select_config(selected_row);    
        }

    });

    async function select_config(selected){
        var conf_id = $(selected).attr('data');
        selected_config = conf_id;
        await editor.load_config(conf_id);
        $("[name='name']", "#save_draft_modal").val($(selected).find('td:eq(0)').text());
        $("[name='name']", "#release_modal").val($(selected).find('td:eq(0)').text());
        $(selected).addClass('active').siblings().removeClass('active');
        $('#draft_table tr').not(selected).removeClass('active');
    }

    $('#save_draft_btn').on('click', async function () {
        if(selected_config!=0){
            $("#save_draft_modal").modal("show");        
            if(await editor.is_conf_released(selected_config)){
                $("[name='name']", "#save_draft_modal").prop("readOnly", false);
            }else{
                $("[name='name']", "#save_draft_modal").attr("readOnly", true);
            }
        }else{
            show_worning("", "No config selected");
        }
    });

    $('#save_draft_conf_btn').on('click', async function(){
        let name = $("[name='name']", "#save_draft_modal").val().trim();
        let changelog = $("[name='changelog']", "#save_draft_modal").val();
        if(name!=""){
            if(await editor.save_config(selected_config, name, changelog)){
                let result = await editor.get_config_history(selected_device);
                await update_config_manager_tables(result);
                show_notification("","Config succsesfully saved");
            }else{
                show_worning("", "No config selected");
            }
            $("#save_draft_modal").modal("hide");
            $("[name='changelog']", "#save_draft_modal").val("");
        }else{
            document.getElementById("nameWarning").style.display = "inline";
        }
    });

    $("#release_btn").on('click', async function(){
        if(selected_config === 0){
            show_worning("", "No config selected");
        }else if(selected_device === 0){
            show_worning("", "No device type selected");
        }else if(await editor.is_conf_released(selected_config)){
            $("#already_released_modal").modal("show");
        }else{
            if(!await editor.is_config_edited()){
                $("[name='changelog']", "#release_modal").val(await editor.get_selected_changelog());
                $("[name='changelog']", "#release_modal").val();
                $("#release_modal").modal("show");
            }else{
                show_worning("Unsaved changes in editor", "You have unsaved changes in your editor, config must be saved before releasing")
            }
        }
    });

    $('#release_new_conf_btn').on('click', async function(){
        editor.release_config(selected_config);
        let result = await editor.get_config_history(selected_device);
        await update_config_manager_tables(result);
        $("#release_modal").modal("hide");
    });

    $("#new_config_btn").on('click', function(){
        if(selected_device!=0){
            $("#new_config_modal").modal("show");
        }else{
            show_worning("", "No device type selected");
        }
    });

    $("#save_new_conf_btn").on('click', async function(){
        let name = $("[name='name']", "#new_config_modal").val().trim();
        if(name != ""){
            let changelog = $("[name='changelog']", "#new_config_modal").val();
            if(await editor.save_new_config(name, changelog, selected_device)){
                let result = await editor.get_config_history(selected_device);
                await update_config_manager_tables(result);
                show_notification("","Config succsesfully saved");
            }else{
                show_worning("", "No config selected");
            }
            $("#new_config_modal").modal("hide");
            $("[name='name']", "#new_config_modal").val("");
            $("[name='changelog']", "#new_config_modal").val("");
            await editor.clear_editor();
            await editor.unlock_editor();
        }else{
            document.getElementById("nameWarning").style.display = "inline";
        }
    });

    if('serial' in navigator){
        console.log("Serial supported");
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
    }else{
        console.log("Serial NOT supported");
        show_worning("Serail not Supported", "It apears that your browser does not support serial connection that is requiered to run tests");
    }

    async function update_config_manager_tables(result){
        let config_history_table_html="";
        let config_draft_table_html="";
        let new_line;
        result.forEach(conf => {
            if(conf['revision']!=0){
                let new_history = "<tr data='"+conf['id']+"'><td>Rev: "+conf['revision']+" - "+conf['name']+"</td></tr>";
                config_history_table_html += new_history;
            }else{
                let new_draft = "<tr data='"+conf['id']+"'><td>"+conf['name']+"</td></tr>";
                config_draft_table_html += new_draft;
            }
        });
            
        await $("#history_table").html(config_history_table_html);
        await $("#draft_table").html(config_draft_table_html);
    }


    function show_worning(label, msg){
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