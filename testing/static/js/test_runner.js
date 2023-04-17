$(document).ready(function(){

    $("#submit_device_test").on('click', function(){
        console.log("Device submit button pressed!");

        $("#submit_device_test").attr("disabled", "disabled");

        var formdata = new FormData();
        formdata.append("device_id", $("[name='device_id']").val());
        formdata.append("pcb_id", $("[name='device_pcb_id']").val());
        formdata.append("results", $("[name='device_results']").checked());
        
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

    $("#submit_pcb_test").on('click', function(){
        console.log("PCB submit button pressed!");

        $("#submit_pcb_test").attr("disabled", "disabled");

        var formdata = new FormData();
        formdata.append("pcb_id", $("[name='pcb_id']").val());
        formdata.append("results", $("[name='pcb_results']").val());
        
        $.ajax({
            url: 'api/pcb-add',
            type: 'POST',
            data: formdata,
            contentType: false,
            cache: false,
            processData: false,
            success: function(d) {
                console.log(d);
                if (d == "ok") {
                    $("#submit_pcb_test").attr("disabled", null);
                    location.reload();
                }
            }
        }); 
    });


});