$(document).ready(function(){
    $('table tr').on('click', function() {
        var data = $(this).find('td:eq(1)').text(); // get data from second cell of clicked row
        $('.ui.sidebar').sidebar('show');       
    });
});