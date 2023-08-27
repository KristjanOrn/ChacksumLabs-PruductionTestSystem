$(document).ready(function () {


    let selected_device = 0;

    $('#device_type_table').on('click','tr', async function() {
        let selected_row = this;
        if(await device_is_edited()){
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
        let device_info = await get_device_type_info(device_type_id);
        await update_device_view(device_info)
        $(selected).addClass('active').siblings().removeClass('active');
        $("#save_device_btn").hide();
        $("#edit_device_btn").show();
        $("#cancel_device_edit_btn").hide();
    }

    async function device_is_edited(){
        return false;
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
        $("#device_type_name").val(device_info['name']);
        $("#lowest_id_form").val(device_info['lowest_id']);
        $("#highest_id_form").val(device_info['highest_id']);
    }

});