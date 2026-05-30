<script>
	export default {
		onLaunch: function() {
			console.log('App Launch')
		},
		onShow: function() {
			console.log('App Show')
		},
		onHide: function() {
			console.log('App Hide')
		}
	}
</script>

<style>
	/* Global reset & base styles */
	page {
		background: #07070d;
		color: #fff;
		font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
		-webkit-font-smoothing: antialiased;
	}

	/* Hide scrollbar for cleaner look */
	::-webkit-scrollbar {
		display: none;
		width: 0;
		height: 0;
	}

	/* Smooth transitions for view changes */
	view {
		box-sizing: border-box;
	}
</style>
