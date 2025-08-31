$(document).ready(function () {

    let selected_device = 0;
    let editing = false;

    $("#new_device_button").on('click', async function(){
        if(editing){
            $("#unsaved_changes_modal").modal({
                closable: false,
                onApprove: async function() {
                  // Handle "Continue" button click
                  $("#new_device_modal").modal("show");
                  cancel_edit();
                  editing=false;
                },
                onDeny: async function() {
                  // Handle "Cancel" button click
                  return;
                }
            }).modal('show');
        }else{
            $("#new_device_modal").modal("show")
        }
    });

    $("#save_new_device_btn").on('click', async function(){
        if(await validate_device_form("#new_device_modal")){
            let name = $("[name= 'device_type_name']", "#new_device_modal").val();
            let id_type = $('#new_id_type_selection').dropdown('get value');
            let lowest_id = $("[name = 'lowest_id_form']", "#new_device_modal").val();
            let highest_id = $("[name = 'highest_id_form']", "#new_device_modal").val();
            let res = await save_new_device_type(name, id_type, lowest_id, highest_id);
            if(res.status == 'ok'){
                $("#new_device_modal").modal("hide");
                let devices = await get_device_types();
                await update_device_list(devices);
                $("[name= 'device_type_name']", "#new_device_modal").val("");
                $("[name = 'lowest_id_form']", "#new_device_modal").val("");
                $("[name = 'highest_id_form']", "#new_device_modal").val("");
                await select_device_type(res.id);
            }else if(res.status === 'exists'){
                $("#name_exists_warning", '#new_device_modal').css("display", "inline");
            }else if(res.status == 'error'){
                $("#new_device_modal").modal("hide");
                show_warning("Warning", res.msg);
            }else{
                show_warning("Something went wrong");
            }
            
        } 
    })

    $('#edit_device_btn').on('click', async function() {
        $("#save_device_btn").show();
        $("#edit_device_btn").hide();
        $("#cancel_device_edit_btn").show();
        $("[name = 'device_type_name']", "#edit_form").removeAttr('readonly');
        $("[name = 'lowest_id_form']", "#edit_form").removeAttr('readonly');
        $("[name = 'highest_id_form']", "#edit_form").removeAttr('readonly');
        $('#id_type_selection').removeClass('disabled');
        $('#id_type_selection').dropdown('setting', 'disabled', false);
        editing = true;
    });

    $('#save_device_btn').on('click', async function() {

        if(await validate_device_form("#edit_form")){
            let name = $("[name = 'device_type_name']", "#edit_form").val();
            let id_type = $('#id_type_selection').dropdown('get value');
            let lowest_id = $("[name = 'lowest_id_form']", "#edit_form").val();
            let highest_id = $("[name = 'highest_id_form']", "#edit_form").val();
            await save_device_type_edit(name, id_type, lowest_id, highest_id)
            $("#save_device_btn").hide();
            $("#edit_device_btn").show();
            $("#cancel_device_edit_btn").hide();
            $("[name = 'device_type_name']", "#edit_form").attr('readonly', true);
            $("[name = 'lowest_id_form']", "#edit_form").attr('readonly', true);
            $("[name = 'highest_id_form']", "#edit_form").attr('readonly', true);
            $('#id_type_selection').addClass('disabled');
            $('#id_type_selection').dropdown('setting', 'disabled', true);
            editing = false;
            let devices = await get_device_types();
            await update_device_list(devices);
        } 
    });

    $('#cancel_device_edit_btn').on('click', cancel_edit);
    $('#id_type_selection').dropdown();

    $('#id_type_selection').dropdown({
        onChange: function(value, text, $selectedItem) {
            console.log('Selected value:', value);

            // Example: show ID range fields only for 'int'
            if (value === 'int') {
                $('#device_id_range_fields').show();
            } else {
                $('#device_id_range_fields').hide();
            }

            // You can also perform other actions based on the selected value
        }
    });
    $('#new_id_type_selection').dropdown({
        onChange: function(value, text, $selectedItem) {
            console.log('Selected value:', value);

            // Example: show ID range fields only for 'int'
            if (value === 'int') {
                $('#new_device_id_range_fields').show();
            } else {
                $('#new_device_id_range_fields').hide();
            }

            // You can also perform other actions based on the selected value
        }
    });

    async function cancel_edit() {
        $("#save_device_btn").hide();
        $("#edit_device_btn").show();
        $("#cancel_device_edit_btn").hide();
        let device_info = await get_device_type_info(selected_device);
        await update_device_view(device_info);
        $("[name = 'device_type_name']", "#edit_form").attr('readonly', true);
        $("[name = 'lowest_id_form']", "#edit_form").attr('readonly', true);
        $("[name = 'highest_id_form']", "#edit_form").attr('readonly', true);
        $("#highest_id_warning", "#edit_form").css("display", "none");
        $("#lowest_id_warning", "#edit_form").css("display", "none");
        $("#name_warning", "#edit_form").css("display", "none");
        $("#reversed_id_warning", "#edit_form").css("display", "none");
        $("#highest_id_int_warning", "#edit_form").css("display", "none");
        $("#lowest_id_int_warning", "#edit_form").css("display", "none");
        $('#id_type_selection').addClass('disabled');
        $('#id_type_selection').dropdown('setting', 'disabled', true);
        editing = false;
    }

    $('#device_type_table').on('click','tr', async function() {
        let device_type_id = $(this).attr('data');
        
        if(editing){
            $("#unsaved_changes_modal").modal({
                closable: false,
                onApprove: async function() {
                  // Handle "Continue" button click
                  await select_device_type(device_type_id);
                  editing=false;
                },
                onDeny: async function() {
                  // Handle "Cancel" button click
                  return;
                }
            }).modal('show');
        }else{
            await select_device_type(device_type_id);
        }
    });

    async function save_device_type_edit(name, id_type, lowest_id, highest_id){
        return new Promise((resolve,reject)=>{
            var formdata = new FormData();
            formdata.append("device_type", selected_device);
            formdata.append("name", name);
            formdata.append("id_type", id_type);
            formdata.append("lowest_id", +lowest_id);
            formdata.append("highest_id", +highest_id);
            $.ajax({
                url: '/scanning/api/edit_device_type',
                type: 'POST',
                data: formdata,
                headers: {
                    'X-CSRFToken': csrfToken
                },
                contentType: false,
                cache: false,
                processData: false,
                success: (d) => {
                    if (d == "ok") {
                        resolve(true);
                    }
                }
            });
        });
    }

    async function save_new_device_type(name, id_type, lowest_id, highest_id){
        return new Promise((resolve,reject)=>{
            var formdata = new FormData();
            formdata.append("name", name);
            formdata.append("id_type", id_type);
            formdata.append("lowest_id", lowest_id);
            formdata.append("highest_id", highest_id);
            $.ajax({
                url: '/scanning/api/add_device_type',
                type: 'POST',
                data: formdata,
                headers: {
                    'X-CSRFToken': csrfToken
                },
                contentType: false,
                cache: false,
                processData: false,
                success: (d) => {
                    resolve(d);
                }
            });
        });
    }
    
    async function get_device_types(device_type){
        return new Promise((resolve)=>{
            $.ajax({
                dataType: "json",
                url: "/scanning/api/get_device_types",
                success: function(data) {   
                    resolve(data);
                }
            });
        });
    }

    async function validate_device_form(form){
        const selector = $(form);
        let ret = true;
        if($("[name = 'device_type_name']", selector).val()===""){
            $("#name_warning", selector).css("display", "inline");
            ret = false;
        }else{
            $("#name_warning", selector).css("display", "none");
        }
        if($('#id_type_selection').dropdown('get value') === 'int' || $('#new_id_type_selection').dropdown('get value') === 'int'){
            if($("[name = 'lowest_id_form']", selector).val()===""){
                $("#lowest_id_warning", selector).css("display", "inline");
                ret = false;
            }else{
                $("#lowest_id_warning", selector).css("display", "none");
            }
            if($("[name = 'highest_id_form']", selector).val()===""){
                $("#highest_id_warning", selector).css("display", "inline");
                ret = false;
            }else{
                $("#highest_id_warning", selector).css("display", "none");
            }
            let highest_id = parseInt($("[name = 'highest_id_form']", selector).val());
            let lowest_id = parseInt($("[name = 'lowest_id_form']", selector).val());

            if(isNaN(highest_id) || highest_id != $("[name = 'highest_id_form']", selector).val()){
                $("#highest_id_int_warning", selector).css("display", "inline");
                ret = false;
            }else{
                $("#highest_id_int_warning", selector).css("display", "none");
            }

            if(isNaN(lowest_id) || lowest_id != $("[name = 'lowest_id_form']", selector).val()){
                $("#lowest_id_int_warning", selector).css("display", "inline");
                ret = false;
            }else{
                $("#lowest_id_int_warning", selector).css("display", "none");
            }
            
            if($("[name = 'highest_id_form']", selector).val()<$("[name = 'lowest_id_form']", selector).val()){
                $("#reversed_id_warning", selector).css("display", "inline");
                ret = false;
            }else{
                $("#reversed_id_warning", selector).css("display", "none");
            }
        }
        return ret;
    }

    async function select_device_type(device_type_id){
        selected_device = device_type_id;
        let device_info = await get_device_type_info(device_type_id);
        await update_device_view(device_info)
        $("[data='"+device_type_id+"']").addClass('active').siblings().removeClass('active');
        $("#save_device_btn").hide();
        $("#edit_device_btn").show();
        $("#cancel_device_edit_btn").hide();
        $("[name = 'device_type_name']", "#edit_form").attr('readonly', true);
        $("[name = 'lowest_id_form']", "#edit_form").attr('readonly', true);
        $("[name = 'highest_id_form']", "#edit_form").attr('readonly', true);
    }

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

    async function update_device_view(device_info){
        $("[name = 'device_type_name']", "#edit_form").val(device_info['name']);
        $("[name = 'lowest_id_form']", "#edit_form").val(device_info['lowest_id']);
        $("[name = 'highest_id_form']", "#edit_form").val(device_info['highest_id']);
        // Set the value of the dropdown
        $('#id_type_selection').dropdown('set selected', device_info['id_type']);

        if(device_info['id_type'] == 'hex')
            $("#device_id_range_fields").hide();
        else{
            $("#device_id_range_fields").show();
        }        
    }

    async function update_device_list(result){
        let device_table_html="";
        result.forEach(device => {
            let device_html_row = "<tr data='"+device['id']+"'><td>"+device['name']+"</td></tr>";
            device_table_html += device_html_row;
        });
        await $("#device_type_table").html(device_table_html);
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
});