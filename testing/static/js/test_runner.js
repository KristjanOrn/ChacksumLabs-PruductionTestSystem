$(document).ready(function(){

    $("#submit_device_test").on('click', function(){
        console.log("Device submit button pressed!");

        $("#submit_device_test").attr("disabled", "disabled");

        var formdata = new FormData();
        formdata.append("device_id", $("[name='device_id']").val());
        formdata.append("pcb_id", $("[name='device_pcb_id']").val());
        formdata.append("results", $("[name='device_results']").val());
        
        $.ajax({
            url: 'api/device-add',
            type: 'POST',
            data: formdata,
            contentType: false,
            cache: false,
            processData: false,
            success: function(d) {
                console.log(d);
                if (d == "ok") {
                    $("#submit_device_test").attr("disabled", null);
                    location.reload();
                }
            }
        }); 
    });


});