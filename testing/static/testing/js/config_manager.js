import Serial from './test_serial.js';
import TestRunner from './test_runner.js';
import config_editor from './config_manage/config_editor.js';

$(document).ready(function () {

    const serial = {};
    let tester;

    var text_area = document.getElementById('yaml-editor');
    let editor = new config_editor(text_area);

    $('#device_table').on('click','tr', async function() {
        var device_type_id = $(this).attr('data'); // get data from second cell of clicked row;
        let result = await get_test_history(device_type_id);
        await update_config_manager_tables(result);
        $("#test_result_table").html("");
        $("#editor_tab").text($(this).find('td:eq(0)').text());
    });

    // Handle click on drafts table
    $('#draft_table').on('click', 'tr', async function () {
        // Get the selected row's content and update the main text area
        var conf_id = $(this).attr('data');
        await editor.load_config(conf_id);
    }); 
    
    // Handle click on config history table rows
    $('#history_table').on('click', 'tr', async function () {
        var conf_id = $(this).attr('data');
        await editor.load_config(conf_id);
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

    async function get_test_history(device_type){
        return new Promise((resolve)=>{
            $.ajax({
                dataType: "json",
                url: "/testing/api/get_config_history/"+device_type,
                success: function(data) {   
                    resolve(data);
                }
            });
        });
    }

    async function update_config_manager_tables(result){
        let config_history_table_html="";
        let config_draft_table_html="";
        let new_line;
        result.forEach(conf => {
            console.log(conf['draft']);
            if(conf['draft']===false){
                let new_history = "<tr data='"+conf['id']+"'><td>Rev: "+conf['revision']+" - "+conf['date'].slice(0, -4)+"</td></tr>";
                config_history_table_html += new_history;
            }else{
                let new_draft = "<tr data='"+conf['id']+"'><td>Rev: "+conf['revision']+" - "+conf['date'].slice(0, -4)+"</td></tr>";
                config_draft_table_html += new_draft;
                console.log(config_draft_table_html)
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